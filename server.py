"""ribbon: serves the app and reads fridge photos with Gemini.

Start it with start.sh. The Gemini key lives only here, never in the phone.
Photos are passed to Google and then forgotten: nothing in this file saves them.

Settings (environment variables):
  GEMINI_API_KEY   required, unless RIBBON_DEMO=1
  RIBBON_MODELS    models to try, in order; the next one takes over when one is busy
  RIBBON_PAID      1 if the key is on Google's paid tier (changes the privacy note)
  RIBBON_CODE      if set, people need ?code=... in the link to scan
  RIBBON_DAILY     most photos per day, all users together (default 200)
  RIBBON_DEMO      1 to answer every photo with a saved example, without Google
  PORT             default 8080

On Render (which sets RENDER itself) a RIBBON_CODE of 8 or more characters is required.

See test results:  python3 server.py --stats
"""
import base64
import collections
import datetime
import hmac
import json
import mimetypes
import os
import queue
import socket
import ssl
import sys
import threading
import time
import urllib.error
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

HERE = Path(__file__).resolve().parent
WEB = HERE / "web"
LOG = HERE / "events.jsonl"
KNOWN = HERE / "models.json"  # names of the models this key may use, saved by --check
KEY = os.environ.get("GEMINI_API_KEY", "").strip()
MODELS = [m.strip() for m in os.environ.get("RIBBON_MODELS", "gemini-3.8-flash,gemini-4-hydrogen,gemini-helium,gemini-3.7-flash,gemini-3.6-flash,gemini-3.5-flash,gemini-3.1-flash-lite,gemini-2.5-flash,gemini-2.5-flash-lite").split(",") if m.strip()]
API = os.environ.get("RIBBON_API", "https://generativelanguage.googleapis.com/v1beta")
PAID = os.environ.get("RIBBON_PAID") == "1"
CODE = os.environ.get("RIBBON_CODE", "")
DAILY = int(os.environ.get("RIBBON_DAILY", "200"))
DEMO = os.environ.get("RIBBON_DEMO") == "1"
PORT = int(os.environ.get("PORT", "8080"))
ONLINE = bool(os.environ.get("RENDER"))  # running on Render, not on a computer at home
PER_MINUTE = 20
MAX_BODY = 6_000_000
GIVE_UP = 90  # seconds before a photo stops looking for a free model
PATIENCE = float(os.environ.get("RIBBON_PATIENCE", "8"))  # seconds of silence before another model is asked too
AT_ONCE = 4  # most models working on one photo at the same time
WAIT = float(os.environ.get("RIBBON_WAIT", "35"))
EVENTS = {"open", "scan_done", "by_hand", "answered", "menu", "order", "step", "served", "rating"}
SCHEMA = {"type": "ARRAY", "items": {"type": "OBJECT", "properties": {
    "name": {"type": "STRING"}, "status": {"type": "STRING", "enum": ["sure", "unsure"]},
    "guesses": {"type": "ARRAY", "items": {"type": "STRING"}}, "evidence": {"type": "STRING"},
    "box_2d": {"type": "ARRAY", "items": {"type": "INTEGER"}}},
    "required": ["name", "status", "guesses", "evidence", "box_2d"]}}

lock = threading.Lock()
today = {"day": "", "photos": 0}
recent = collections.defaultdict(collections.deque)

try:
    import certifi
    TLS = ssl.create_default_context(cafile=certifi.where())
except ImportError:
    TLS = ssl.create_default_context()


class Busy(Exception):
    """This model can't answer now; try the next one."""


class BadKey(Exception):
    pass


class Missing(Exception):
    """This key can't use this model at all."""


def log(event, **data):
    row = {"t": datetime.datetime.now().isoformat(timespec="seconds"), "event": event, **data}
    with lock, LOG.open("a", encoding="utf-8") as f:
        f.write(json.dumps(row, ensure_ascii=False) + "\n")
    if ONLINE:  # files there are lost when the server sleeps, so also show it in Render's log
        print(json.dumps(row, ensure_ascii=False), flush=True)


def allow(ip):
    """Protects the key: a limit per phone and one for the whole day."""
    now = time.time()
    day = datetime.date.today().isoformat()
    with lock:
        if today["day"] != day:
            today.update(day=day, photos=0)
            recent.clear()
        q = recent[ip]
        while q and now - q[0] > 60:
            q.popleft()
        if len(q) >= PER_MINUTE or today["photos"] >= DAILY:
            return False
        q.append(now)
        today["photos"] += 1
        return True


def clean(entry):
    if not isinstance(entry, dict) or not str(entry.get("name", "")).strip():
        return None
    box = entry.get("box_2d")
    try:
        y1, x1, y2, x2 = (max(0, min(1000, int(v))) for v in box)
        box = [min(y1, y2), min(x1, x2), max(y1, y2), max(x1, x2)]
        if box[2] - box[0] < 5 or box[3] - box[1] < 5:
            box = None
    except (TypeError, ValueError):
        box = None
    guesses = entry.get("guesses")
    guesses = [str(g)[:40] for g in guesses[:3]] if isinstance(guesses, list) else []
    sure = entry.get("status") == "sure"
    return {"name": str(entry["name"])[:60], "sure": sure, "guesses": [] if sure else guesses, "box": box}


class Objects:
    """Pulls finished {...} objects out of JSON text while it is still arriving."""

    def __init__(self):
        self.buf, self.depth, self.text, self.esc = [], 0, False, False

    def feed(self, chunk):
        for ch in chunk:
            if self.depth:
                self.buf.append(ch)
            if self.text:
                if self.esc:
                    self.esc = False
                elif ch == "\\":
                    self.esc = True
                elif ch == '"':
                    self.text = False
            elif ch == '"':
                self.text = True
            elif ch == "{":
                if not self.depth:
                    self.buf = ["{"]
                self.depth += 1
            elif ch == "}" and self.depth:
                self.depth -= 1
                if not self.depth:
                    try:
                        yield json.loads("".join(self.buf))
                    except ValueError:
                        pass


def ask(model, image, thinking=True):
    config = {"responseMimeType": "application/json", "responseSchema": SCHEMA}
    if thinking:
        config["thinkingConfig"] = {"thinkingLevel": "low"}
    body = {"contents": [{"role": "user", "parts": [
        {"inlineData": {"mimeType": "image/jpeg", "data": image}},
        {"text": (HERE / "prompt.txt").read_text(encoding="utf-8")}]}], "generationConfig": config}
    req = urllib.request.Request(f"{API}/models/{model}:streamGenerateContent?alt=sse",
                                 json.dumps(body).encode(), {"Content-Type": "application/json", "x-goog-api-key": KEY})
    try:
        reply = urllib.request.urlopen(req, timeout=WAIT, context=TLS if API.startswith("https") else None)
    except urllib.error.HTTPError as e:
        detail = e.read(2000).decode("utf-8", "replace")
        if e.code in (401, 403) or "API key not valid" in detail:
            raise BadKey(detail[:300]) from None
        if e.code == 404:
            raise Missing(detail[:120]) from None
        if e.code == 400 and thinking and "hinking" in detail:
            yield from ask(model, image, False)
            return
        raise Busy(f"{e.code} {detail[:200]}") from None
    except OSError as e:
        raise Busy(str(e)) from None
    objects, complete = Objects(), False
    try:
        with reply:
            for line in reply:
                if not line.startswith(b"data:"):
                    continue
                part = json.loads(line[5:])
                if "error" in part:
                    raise Busy(str(part["error"])[:200])
                for c in part.get("candidates", [])[:1]:
                    for p in (c.get("content") or {}).get("parts", []):
                        if p.get("text") and not p.get("thought"):
                            yield from objects.feed(p["text"])
                    complete = complete or bool(c.get("finishReason"))
    except (OSError, ValueError) as e:
        raise Busy(f"cut off: {e}") from None
    if not complete:
        raise Busy("the answer stopped early")


def scan(image):
    """Yields events: food, retry, done or failed."""
    if DEMO:
        for entry in json.loads((HERE / "demo.json").read_text(encoding="utf-8")):
            time.sleep(0.25)
            yield {"type": "food", **clean(entry)}
        yield {"type": "done"}
        return
    # A race: ask one model, and if it is slow or busy ask the next as well.
    # The first one to name a food wins, and the others are ignored.
    start, seen, inbox, stop = time.time(), set(), queue.Queue(), threading.Event()
    waiting, running, winner, asked, next_at = list(MODELS) * 4, set(), None, 0, 0.0
    empty = 0

    def work(model):
        try:
            for entry in ask(model, image):
                if stop.is_set():
                    return
                inbox.put((model, "food", entry))
            inbox.put((model, "end", None))
        except (Busy, Missing, BadKey) as e:
            inbox.put((model, type(e).__name__, " ".join(str(e).split())))
        except Exception as e:  # never leave the person waiting because of a bug here
            inbox.put((model, "Busy", f"unexpected: {e!r}"))

    def finished(**extra):
        log("photo", model=winner, tries=asked, foods=len(seen), seconds=round(time.time() - start, 1), **extra)

    try:
        while True:
            now = time.time()
            free = [m for m in waiting if m not in running]
            if winner is None and free and now - start < GIVE_UP and len(running) < AT_ONCE and (not running or now >= next_at):
                model = free[0]
                waiting.remove(model)
                running.add(model)
                asked += 1
                next_at = now + PATIENCE
                threading.Thread(target=work, args=(model,), daemon=True).start()
                if asked > 1:
                    yield {"type": "retry"}
                    if asked > len(MODELS):
                        time.sleep(2.5)
                continue
            if winner is None and (now - start >= GIVE_UP or not (running or free)):
                break
            try:
                model, kind, value = inbox.get(timeout=1)
            except queue.Empty:
                continue
            if kind == "food":
                food = clean(value)
                if not food or winner not in (None, model):
                    continue
                winner = model
                spot = (food["name"].lower(), tuple(v // 60 for v in food["box"] or ()))
                if spot not in seen:
                    seen.add(spot)
                    yield {"type": "food", **food}
                continue
            running.discard(model)
            if kind == "end":
                if winner == model:
                    finished()
                    yield {"type": "done"}
                    return
                empty += 1  # it answered, but saw no food; believe it when a second one agrees
                if winner is None and empty == 2:
                    winner = model
                    finished()
                    yield {"type": "done"}
                    return
                continue
            if kind == "BadKey":
                print(f"\nGoogle did not accept the key: {value[:300]}\n", flush=True)
                log("photo_failed", why="key")
                yield {"type": "failed", "why": "key"}
                return
            if kind == "Missing":
                waiting = [m for m in waiting if m != model]
                if model in MODELS and len(MODELS) > 1:
                    MODELS.remove(model)
                continue
            print(f"  {model}: {value[:110]}", flush=True)
            log("busy", model=model, why=value[:160])
            if winner == model:
                if len(seen) >= 3:
                    finished(partial=True)
                    yield {"type": "done", "partial": True}
                    return
                winner = None
            next_at = 0.0
        log("photo_failed", why="busy", foods=len(seen), tries=asked, seconds=round(time.time() - start, 1))
        yield {"type": "failed"}
    finally:
        stop.set()


class App(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    server_version = "ribbon"
    sys_version = ""
    timeout = 60

    def log_message(self, *args):
        pass

    def answer(self, status, body=b"", kind="application/json", cache="no-store"):
        if not isinstance(body, bytes):
            body = json.dumps(body, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header("Content-Type", kind)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", cache)
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("Content-Security-Policy", "default-src 'self'; img-src 'self' blob: data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'")
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(body)

    def do_GET(self):
        path = self.path.split("?")[0]
        if path == "/api/config":
            return self.answer(200, {"paid": PAID, "demo": DEMO})
        file = (WEB / ("index.html" if path == "/" else path.lstrip("/"))).resolve()
        if WEB not in file.parents or not file.is_file():
            return self.answer(404, {"error": "not found"})
        kind = {".webp": "image/webp", ".woff2": "font/woff2", ".js": "text/javascript; charset=utf-8",
                ".html": "text/html; charset=utf-8", ".webmanifest": "application/manifest+json"}.get(file.suffix)
        fixed = file.suffix in (".webp", ".woff2", ".png")
        self.answer(200, file.read_bytes(), kind or mimetypes.guess_type(file.name)[0] or "application/octet-stream",
                    "public, max-age=86400" if fixed else "no-cache")

    do_HEAD = do_GET

    def body(self):
        try:
            size = int(self.headers.get("Content-Length", ""))
        except ValueError:
            size = -1
        if not 0 < size <= MAX_BODY:
            self.close_connection = True
            return None
        try:
            data = json.loads(self.rfile.read(size))
        except ValueError:
            return None
        return data if isinstance(data, dict) else None

    def do_POST(self):
        data = self.body()
        if data is None:
            return self.answer(400, {"error": "bad request"})
        if self.path == "/api/event":
            if data.get("event") in EVENTS:
                keep = {k: v for k, v in data.items() if k in ("who", "dish", "value", "seconds", "foods") and isinstance(v, (str, int, float))}
                log(data["event"], **{k: v[:40] if isinstance(v, str) else v for k, v in keep.items()})
            return self.answer(204)
        if self.path != "/api/scan":
            return self.answer(404, {"error": "not found"})
        if CODE and not hmac.compare_digest(str(data.get("code", "")).encode(), CODE.encode()):
            time.sleep(1)  # makes guessing slow
            return self.answer(403, {"error": "code"})
        image = data.get("image")
        try:
            ok = isinstance(image, str) and base64.b64decode(image, validate=True)[:3] == b"\xff\xd8\xff"
        except ValueError:
            ok = False
        if not ok:
            return self.answer(400, {"error": "not a photo"})
        forwarded = self.headers.get("X-Forwarded-For", "") if ONLINE else ""
        if not allow(forwarded.split(",")[0].strip() or self.client_address[0]):
            return self.answer(429, {"error": "limit"})
        self.send_response(200)
        self.send_header("Content-Type", "application/x-ndjson")
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Accel-Buffering", "no")
        self.send_header("Transfer-Encoding", "chunked")
        self.end_headers()
        try:
            for event in scan(image):
                line = json.dumps(event, ensure_ascii=False).encode() + b"\n"
                self.wfile.write(b"%x\r\n%s\r\n" % (len(line), line))
                self.wfile.flush()
            self.wfile.write(b"0\r\n\r\n")
        except OSError:
            self.close_connection = True  # the person closed the page


def check_key():
    """Asks Google whether the key works. Costs nothing. Exit code 0 = fine, 3 = refused, 0 with a note if unreachable."""
    req = urllib.request.Request(f"{API}/models?pageSize=1000", headers={"x-goog-api-key": KEY})
    try:
        with urllib.request.urlopen(req, timeout=20, context=TLS if API.startswith("https") else None) as reply:
            names = [m["name"].split("/")[-1] for m in json.loads(reply.read()).get("models", [])
                     if "generateContent" in m.get("supportedGenerationMethods", ["generateContent"])]
        KNOWN.write_text(json.dumps(names, indent=0), encoding="utf-8")
        ready = [m for m in MODELS if m in names]
        print(f"Google accepted the key. {len(ready)} models can read your photos.")
        return 0
    except urllib.error.HTTPError as e:
        text = e.read(4000).decode("utf-8", "replace")
        if e.code not in (400, 401, 403):
            print(f"Google is busy right now (code {e.code}), so I couldn't check the key. Starting anyway.")
            return 0
        try:
            text = json.loads(text)["error"]["message"]
        except (ValueError, KeyError, TypeError):
            pass
        print(f"Google refused this key ({e.code}): {str(text)[:300].replace(KEY, '[your key]')}")
        return 3
    except OSError as e:
        print(f"I couldn't reach Google to check the key ({e}). Starting anyway.")
        return 0


def stats():
    if not LOG.exists():
        return print("No one has used it yet.")
    rows = [json.loads(x) for x in LOG.read_text(encoding="utf-8").splitlines() if x.strip()]
    by = lambda e: [r for r in rows if r["event"] == e]
    people = collections.defaultdict(set)
    for r in rows:
        if r.get("who"):
            people[r["who"]].add(r["t"][:10])
    photos, failed = by("photo"), by("photo_failed")
    print(f"People:            {len(people)}, and {sum(len(d) > 1 for d in people.values())} came back on another day")
    print(f"Photos read:       {len(photos)}, failed: {len(failed)}, Google busy: {len(by('busy'))} times")
    if photos:
        times = sorted(r["seconds"] for r in photos)
        print(f"Time per photo:    {times[len(times) // 2]} seconds in the middle, {times[-1]} at worst")
    print(f"Dishes ordered:    {len(by('order'))}, finished: {len(by('served'))}")
    for dish, n in collections.Counter(r.get("dish") for r in by("order")).most_common():
        print(f"   {n} x {dish}")
    for v, n in collections.Counter(r.get("value") for r in by("rating")).most_common():
        print(f"Rated '{v}': {n}")


def main():
    if "--stats" in sys.argv:
        return stats()
    if "--check" in sys.argv:
        sys.exit(check_key())
    if not KEY and not DEMO:
        sys.exit("No Gemini key. In Render, add GEMINI_API_KEY under Environment." if ONLINE else "No Gemini key. Start the app with: bash start.sh")
    if ONLINE and not (len(CODE) >= 8 and CODE.isascii() and CODE.isalnum()):
        sys.exit("RIBBON_CODE is missing or not safe. In Render, under Environment, set it to 8 or more letters and numbers, without spaces.")
    try:
        names = json.loads(KNOWN.read_text(encoding="utf-8"))
        MODELS[:] = [m for m in MODELS if m in names] or MODELS
    except (OSError, ValueError):
        pass
    server = ThreadingHTTPServer(("0.0.0.0", PORT), App)
    server.daemon_threads = True
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(("192.0.2.1", 9))
        ip = s.getsockname()[0]
    except OSError:
        ip = ""
    finally:
        s.close()
    if ONLINE:
        print("ribbon is running." + (" (example mode)" if DEMO else ""), flush=True)
        return server.serve_forever()
    link = "/?code=" + CODE if CODE else ""
    print("\nribbon is running." + (" (example mode: every photo gets the same answer)" if DEMO else ""))
    print(f"\n  On this computer:  http://localhost:{PORT}{link}")
    if ip:
        print(f"  On your phone:     http://{ip}:{PORT}{link}   (same Wi-Fi)")
    print("\nKeep this window open. Press Control and C to stop.\n", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopped.")


if __name__ == "__main__":
    main()
