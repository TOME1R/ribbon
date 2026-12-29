// What counts as which ingredient, and the dishes ribbon can put on the menu.
// To add a dish: add its pictures to img/, then an entry to DISHES. Cook it and time it first.

// [id, name people see, words that match, words that rule it out]
export const FOODS = [
  ['egg', 'Eggs', /\beggs?\b/, /salad|noodle|roll|egg ?nog|chocolate/],
  ['bread', 'Bread', /\b(bread|toast|loaf|baguette)\b/, /banana|fruit|garlic|ginger|crumb|raisin|meat|cake/],
  ['tomato', 'Tomatoes', /\btomato(es)?\b/, /ketchup|sauce|passata|pur[eé]e|paste|juice|soup|pickled|canned|tinned|sun-?dried|pizza/],
  ['cheese', 'Cheese', /\b(cheddar|gouda|edam|emmental|gruy[eè]re|swiss cheese|mozzarella)\b|cheese slices?|sliced cheese|cheese block|block of cheese|\byellow cheese\b|^(hard |grated |shredded )?cheese$/, /cream cheese|spread|cake|burger|pizza|string/],
  ['apple', 'Apples', /\bapples?\b/, /juice|sauce|turnover|pine|cider|pie|custard/],
  ['carrot', 'Carrots', /\bcarrots?\b/, /juice|cake|soup/],
  ['beef', 'Beef patties', /\b(beef|burger|hamburger) (patty|patties)\b|\b(ground|minced) beef\b|\bbeef mince\b/, /vegan|veggie|plant|chicken|turkey|pork|lamb|fish/],
  ['herb', 'Fresh herbs', /\b(parsley|cilantro|coriander|basil|chives|dill|herbs?)\b/, /paste|pesto|dressing|dried|cheese|butter/],
  ['greens', 'Salad greens', /\blettuce\b|\b(salad|leafy|mixed) greens\b|\b(arugula|rocket|spinach)\b/, /frozen|dip|soup/],
  ['mayo', 'Mayonnaise', /\bmayo(nnaise)?\b/, null],
  ['cucumber', 'Cucumber', /\bcucumbers?\b/, /pickle|water|salad/],
  ['yogurt', 'Yogurt', /\byog(h)?urt\b|\bskyr\b/, /drink|dressing|raisin|frozen/],
  ['sourcream', 'Sour cream', /\bsour cream\b|\bcr[eè]me fra[iî]che\b/, /chips|crisps|chocolate/],
  ['butter', 'Butter', /\bbutter\b/, /peanut|almond|nut |cookie|buttermilk|lettuce/],
  ['parmesan', 'Parmesan', /\bparmesan\b|\bparmigiano\b|\bpecorino\b|\bgrana padano\b/, null],
  ['hummus', 'Hummus', /\bh(o)?umm?ous\b|\bhumm?us\b/, null],
  ['pepper', 'Bell peppers', /\b(bell|red|yellow|green|orange|sweet) peppers?\b/, /paste|flakes|sauce|jar|pickled/],
  ['onion', 'Onions', /\bonions?\b|\bscallions?\b|\bleeks?\b/, /ring|dip|soup|pickled|fried/],
  ['peas', 'Peas', /\bpeas\b/, /chick|soup|snack|wasabi/],
  ['banana', 'Bananas', /\bbananas?\b/, /bread|chips|cake|milk|muffin/],
  ['berries', 'Berries', /\b(straw|blue|rasp|black)berr(y|ies)\b|^berries$/, /jam|yog|juice|turnover|cake|jelly|pie/],
  ['feta', 'Feta', /\bfeta\b|\bbulgarian cheese\b/, null],
  ['lemon', 'Lemon', /\blemons?\b/, /curd|squash|juice|soda|cake|drink|yog/],
  ['milk', 'Milk', /^(whole |skimmed |semi-skimmed |fresh )?milk$/, null],
  ['pasta', 'Pasta', /\b(pasta|spaghetti|penne|fusilli|macaroni|linguine)\b/, /sauce|salad|filled|bake/],
  ['rice', 'Rice', /\brice\b/, /noodle|cake|pudding|milk|paper|vinegar|drink/],
  ['potato', 'Potatoes', /\bpotato(es)?\b/, /chips|crisps|salad|sweet|mash/],
  ['tortilla', 'Tortillas', /\btortillas?\b|\bwraps?\b/, /chips|plastic|cling|foil/],
  ['noodles', 'Noodles', /\bnoodles?\b|\b(ramen|udon|soba)\b/, /soup|salad|cup/],
  ['chicken', 'Chicken', /\bchicken\b/, /nugget|soup|salad|stock|broth|sausage|ham|slices?|deli|egg|liver|noodle|burger|patt|pie|curry/],
  ['lentils', 'Lentils', /\blentils?\b|\bda(a|h)?l\b/, /soup|chips|salad/],
  ['chickpeas', 'Chickpeas', /\bchick ?peas?\b|\bgarbanzos?\b/, /flour|snack|pasta|salad/],
  ['beans', 'Canned beans', /\b(black|kidney|pinto|white|red|canned|cannellini) beans?\b/, /green|baked|coffee|salad|paste/],
  ['tuna', 'Canned tuna', /\btuna\b/, /salad|steak|sandwich|cat|fresh|raw/],
  ['tofu', 'Tofu', /\btofu\b/, null],
  ['soy', 'Soy sauce', /\bsoya? sauce\b/, null],
  ['kimchi', 'Kimchi', /\bkimchi\b/, null],
  ['avocado', 'Avocado', /\bavocados?\b/, /oil|dip|dressing/],
  ['broccoli', 'Broccoli', /\bbroccoli\b/, /soup/],
  ['cabbage', 'Cabbage', /\b(cabbage|bok choy|pak choi)\b/, /pickled|salad/],
  ['mushroom', 'Mushrooms', /\bmushrooms?\b/, /soup|sauce|pickled/],
  ['zucchini', 'Zucchini', /\b(zucchinis?|courgettes?)\b/, null],
  ['greenbeans', 'Green beans', /\bgreen beans?\b/, null],
  ['sauce', 'Tomato sauce', /\b(pasta|tomato|marinara) sauce\b|\bpassata\b|\b(canned|tinned|crushed|chopped) tomatoes\b/, /ketchup|fish/],
];

export function idFor(name) {
  const n = name.toLowerCase();
  const f = FOODS.find(([, , yes, no]) => yes.test(n) && !(no && no.test(n)));
  return f ? f[0] : null;
}
// Things that usually live outside the fridge. ribbon asks about these once.
export const CUPBOARD = ['rice', 'pasta', 'noodles', 'bread', 'tortilla', 'potato', 'onion', 'sauce', 'lentils', 'chickpeas', 'beans', 'tuna', 'soy', 'banana'];

// What each food has in it. Used to leave out dishes and to write the "Contains" line.
// When unsure, say it's there: most kimchi has fish or shrimp, most tortillas are wheat, many noodles have egg.
const TAGS = {
  egg: ['egg'], mayo: ['egg'], bread: ['wheat'], pasta: ['wheat'], tortilla: ['wheat'], noodles: ['wheat', 'egg'],
  cheese: ['milk'], yogurt: ['milk'], sourcream: ['milk'], butter: ['milk'], parmesan: ['milk'], feta: ['milk'], milk: ['milk'],
  hummus: ['sesame'], tofu: ['soy'], soy: ['soy', 'wheat'], tuna: ['fish'], kimchi: ['fish'], chicken: ['meat'], beef: ['meat', 'beef'],
};
// What people can say they don't eat: [tag, words on the button]
export const AVOID = [['meat', 'Meat'], ['beef', 'Beef'], ['fish', 'Fish'], ['egg', 'Eggs'], ['milk', 'Milk'], ['wheat', 'Wheat'], ['soy', 'Soy'], ['sesame', 'Sesame']];
export const eats = (id, avoid) => !(TAGS[id] || []).some((t) => avoid.includes(t));
export const label = (id) => FOODS.find((f) => f[0] === id)[1];

const img = (n) => `img/${n}.webp`;
const title = (n) => n.charAt(0).toUpperCase() + n.slice(1);
const list = (a) => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);

// needs: must be there; a list inside means any one of them will do. nice: used when it is there.
// steps and also get has(id), which is true for foods they have and eat. also: what else to have at home (oil, salt and pepper if left out).
const VEG = ['carrot', 'pepper', 'onion', 'broccoli', 'cabbage', 'mushroom', 'peas', 'zucchini', 'greenbeans'];
const NAMES = { carrot: 'carrots', pepper: 'peppers', onion: 'onion', broccoli: 'broccoli', cabbage: 'cabbage', mushroom: 'mushrooms', peas: 'peas', zucchini: 'zucchini', greenbeans: 'green beans' };
const veg = (has) => list(VEG.filter(has).slice(0, 4).map((x) => NAMES[x])) || 'vegetables';
const cookRice = { t: 'Cook the rice', h: '1 cup, the way the packet says.', i: img('rice1') };
const tomatoStep = (has, n = 3) => has('sauce') && !has('tomato') ? { t: 'Warm the sauce', h: 'Pour 1 cup into a pan and let it bubble gently.', i: img('skillet1') }
  : { t: 'Cook the tomatoes', h: `Chop ${n} and cook them in oil until soft, about 7 minutes.`, i: img('skillet1'), timer: 7 };

export const DISHES = [
  { id: 'skillet', name: 'Skillet Eggs in Tomato Sauce', line: 'Soft tomatoes, eggs, and toast for dipping.', min: 15, glow: '214,44,28', needs: ['egg', ['tomato', 'sauce'], 'bread'], nice: ['herb'],
    steps: (has) => [
      has('tomato') ? { t: 'Cook the tomatoes', h: 'Chop 3 and cook them in oil for 7 minutes.', i: img('skillet1'), timer: 7 }
        : { t: 'Warm the sauce', h: 'Pour 1 cup into a pan and let it bubble gently.', i: img('skillet1') },
      { t: 'Crack in 2 eggs', h: 'Then cover the pan.', i: img('skillet2') },
      { t: 'Let the eggs set', h: 'Keep the lid on until they do.', i: img('skillet3') },
      { t: has('herb') ? 'Add the herbs' : 'Toast the bread', h: has('herb') ? 'Serve with toast.' : 'Serve the eggs from the pan.', i: img('skillet') }] },
  { id: 'burger', name: 'Late-Night Diner Burger', line: 'A hot beef patty on toasted bread.', min: 15, glow: '70,140,40', needs: ['beef', 'bread', 'tomato'], nice: ['greens', 'mayo'],
    steps: (has) => [
      { t: 'Fry the patty', h: 'Cook it through, to 71°C (160°F) in the middle.', i: img('burger1') },
      { t: 'Toast the bread', h: '2 slices.', i: img('burger2') },
      { t: 'Stack it up', h: `Patty, ${list(['tomato', has('greens') && 'greens', has('mayo') && 'mayo'].filter(Boolean))}.`, i: img('burger') }] },
  { id: 'grilled', name: 'Apple Grilled Cheese', line: 'Golden, melty, and a little sweet in the middle.', min: 10, glow: '226,140,16', needs: ['bread', 'cheese', 'apple'], nice: [],
    steps: () => [
      { t: 'Slice the apple', h: 'A few thin slices.', i: img('grilled1') },
      { t: 'Fill the bread', h: 'Cheese and apple between 2 slices.', i: img('grilled2') },
      { t: 'Fry it golden', h: 'Low heat, both sides.', i: img('grilled3') }] },
  { id: 'omelette', name: 'Omelette and Crunchy Slaw', line: 'Soft eggs with fresh carrot and apple.', min: 15, glow: '214,70,96', needs: ['egg', 'carrot', 'apple'], nice: ['herb', 'mayo'],
    steps: (has) => [
      { t: 'Make the slaw', h: `Grate 1 carrot and half an apple. Mix in a spoonful of ${has('mayo') ? 'mayo' : 'oil and some salt'}.`, i: img('omelette1') },
      { t: 'Beat 2 eggs', h: has('herb') ? 'Stir in the herbs.' : 'Add a pinch of salt.', i: img('omelette2') },
      { t: 'Cook, then fold', h: 'Go gently. Fold once the eggs are set.', i: img('omelette3') },
      { t: 'Plate it up', h: 'Slaw on the side.', i: img('omelette') }] },
  { id: 'french', name: 'Apple French Toast', line: "Dessert for dinner. The kitchen won't judge.", min: 15, glow: '190,96,30', needs: ['bread', 'egg', 'apple'], nice: [],
    steps: () => [
      { t: 'Cook the apples', h: 'Slices, in a little oil, with cinnamon if you have it. Then set them aside.', i: img('french1') },
      { t: 'Dip the bread', h: '2 slices in 1 beaten egg.', i: img('french2') },
      { t: 'Fry it golden', h: 'Both sides.', i: img('french3') },
      { t: 'Top with apples', h: "That's the whole recipe.", i: img('french') }] },
  { id: 'eggs', name: 'Soft Scrambled Eggs on Toast', line: 'Slow, soft, and ready before you change your mind.', min: 10, glow: '226,170,20', needs: ['egg', 'bread'], nice: ['butter', 'milk', 'herb'],
    steps: (has) => [
      { t: 'Beat 3 eggs', h: has('milk') ? 'With a splash of milk and a pinch of salt.' : 'With a pinch of salt.', i: img('eggs1') },
      { t: 'Cook them slowly', h: `In ${has('butter') ? 'butter' : 'oil'}, on low heat. Keep stirring until they're just set.`, i: img('eggs2') },
      { t: 'Pile it on toast', h: has('herb') ? 'Herbs on top.' : 'A little pepper on top.', i: img('eggs') }] },
  { id: 'redpasta', name: 'Red Sauce Pasta', line: 'The one that fixes a long day.', min: 20, glow: '214,44,28', needs: ['pasta', ['tomato', 'sauce']], nice: ['parmesan', 'herb'],
    steps: (has) => [
      { t: 'Boil the pasta', h: 'In salted water, for as long as the packet says.', i: img('pasta1') },
      has('sauce') ? { t: 'Warm the sauce', h: 'Gently, in a pan.', i: img('skillet1') } : { t: 'Cook the tomatoes', h: 'Chop 4 and cook them in oil for 10 minutes, with some salt.', i: img('skillet1'), timer: 10 },
      { t: 'Mix and serve', h: has('parmesan') ? 'Parmesan on top.' : has('herb') ? 'Herbs on top.' : 'A little oil on top.', i: img('redpasta') }] },
  { id: 'cheesy', name: 'Butter and Cheese Pasta', line: 'Three ingredients. No regrets.', min: 15, glow: '226,150,20', needs: ['pasta', ['parmesan', 'cheese'], 'butter'], nice: [],
    steps: () => [
      { t: 'Boil the pasta', h: 'In salted water, for as long as the packet says. Save a cup of the water.', i: img('pasta1') },
      { t: 'Grate the cheese', h: 'A big handful. Cut a thick slice of butter too.', i: img('cheesy2') },
      { t: 'Stir it all in', h: 'Off the heat, with a splash of the water, until silky.', i: img('cheesy') }] },
  { id: 'rice', name: 'Egg Fried Rice', line: 'Uses up whatever vegetables are left.', min: 25, glow: '214,70,96', needs: ['rice', 'egg', VEG], nice: ['soy'],
    also: () => 'oil and salt', steps: (has) => [
      { t: 'Cook the rice', h: '1 cup, the way the packet says.', i: img('rice1') },
      { t: 'Fry the good bits', h: `Chop the ${veg(has)} small and fry until soft. Stir in 2 eggs until set.`, i: img('rice2') },
      { t: 'Toss in the rice', h: `${has('soy') ? 'Add a splash of soy sauce and stir' : 'Stir'} on high heat for 2 minutes.`, i: img('rice') }] },
  { id: 'potato', name: 'Crispy Potatoes and Cold Dip', line: 'Bar food, minus the bar.', min: 30, glow: '206,120,30', needs: ['potato', ['sourcream', 'yogurt', 'mayo']], nice: ['herb'],
    steps: (has) => [
      { t: 'Cube the potatoes', h: '2 or 3 of them, in small pieces. Pat them dry.', i: img('potato1') },
      { t: 'Fry until crisp', h: 'In oil, on medium heat, about 20 minutes. Turn them now and then.', i: img('potato2'), timer: 20 },
      { t: 'Add the dip', h: `Salt the potatoes. Serve with cold ${has('sourcream') ? 'sour cream' : has('yogurt') ? 'plain yogurt' : 'mayo'}.`, i: img('potato') }] },
  { id: 'quesadilla', name: 'Melted Cheese Quesadilla', line: 'Crisp outside, stretchy inside.', min: 10, glow: '226,140,16', needs: ['tortilla', 'cheese'], nice: [],
    also: () => 'a pan, and nothing else', steps: () => [
      { t: 'Scatter the cheese', h: 'Over one tortilla. Then fold it in half.', i: img('quesadilla1') },
      { t: 'Fry both sides', h: 'Medium heat, dry pan, until golden and melted.', i: img('quesadilla2') },
      { t: 'Cut into wedges', h: 'Wait one minute first. The cheese is very hot.', i: img('quesadilla') }] },
  { id: 'toastie', name: 'Golden Grilled Cheese', line: 'Just bread, cheese, and a little patience.', min: 10, glow: '226,140,16', needs: ['bread', 'cheese'], nice: ['butter'],
    also: (has) => has('butter') ? 'nothing else' : 'a little oil', steps: (has) => [
      { t: 'Fill the bread', h: 'Cheese between 2 slices.', i: img('toastie1') },
      { t: 'Fry it golden', h: `In a little ${has('butter') ? 'butter' : 'oil'}, on low heat, both sides.`, i: img('grilled3') },
      { t: 'Cut it in half', h: 'Corner to corner. It tastes better.', i: img('toastie') }] },
  { id: 'hummus', name: 'Loaded Hummus Toast', line: 'Dinner in five minutes, no pan to wash.', min: 5, glow: '120,150,50', needs: ['hummus', 'bread'], nice: ['cucumber', 'tomato', 'herb'],
    also: () => 'a little oil and salt', steps: (has) => [
      { t: 'Toast the bread', h: '2 slices, well done.', i: img('burger2') },
      { t: 'Load it up', h: has('cucumber') || has('tomato') ? `Thick hummus, then sliced ${list([has('cucumber') && 'cucumber', has('tomato') && 'tomato'].filter(Boolean))}.` : 'Thick hummus, then oil and salt.', i: img('hummus') }] },
  { id: 'salad', name: 'Crunchy Chopped Salad', line: 'Cold, fresh, and very quick.', min: 10, glow: '70,150,50', needs: ['cucumber', 'tomato'], nice: ['greens', 'pepper', 'onion', 'feta', 'herb', 'lemon'],
    also: () => 'oil and salt', steps: (has) => [
      { t: 'Chop it small', h: `${title(list(['cucumber', 'tomato', has('pepper') && 'pepper', has('onion') && 'a little onion'].filter(Boolean)))}.`, i: img('salad1') },
      { t: 'Toss it', h: `With oil, salt${has('lemon') ? ' and lemon' : ''}.${has('feta') ? ' Crumble feta on top.' : ''}`, i: img('salad') }] },
  { id: 'yogurt', name: 'Midnight Fruit Bowl', line: 'For when cooking is not happening.', min: 5, glow: '110,90,200', needs: ['yogurt', ['berries', 'banana', 'apple']], nice: [],
    also: () => 'honey, if you like it sweet', steps: (has) => [
      { t: 'Cut the fruit', h: `${title(list(['banana', 'berries', 'apple'].filter(has)))}, in small pieces.`, i: img('yogurt1') },
      { t: 'Fill the bowl', h: 'Yogurt first, fruit on top.', i: img('yogurt') }] },
  { id: 'chicken', name: 'Chicken and Vegetables on Rice', line: 'Hot, simple, and it uses up the drawer.', min: 30, glow: '70,130,220', needs: ['chicken', 'rice', VEG], nice: ['soy'],
    also: () => 'oil and salt', steps: (has) => [cookRice,
      { t: 'Fry the chicken', h: 'In small pieces, until none is pink: 74°C (165°F) inside. Wash your hands, knife and board after.', i: img('chicken1') },
      { t: 'Add the vegetables', h: `Chop the ${veg(has)} small. Fry with the chicken for 5 minutes.`, i: img('veg1'), timer: 5 },
      { t: 'Serve on the rice', h: has('soy') ? 'With a splash of soy sauce.' : 'Add salt until it tastes right.', i: img('chicken') }] },
  { id: 'dal', name: 'Golden Lentil Dal', line: 'Warm, soft, and very hard to get wrong.', min: 35, glow: '226,160,30', needs: ['lentils', ['onion', 'tomato', 'sauce']], nice: ['herb', 'rice'],
    also: () => 'oil, salt, and cumin or curry powder', steps: (has) => [
      { t: 'Simmer the lentils', h: 'Rinse 1 cup. Boil gently in 3 cups of water until soft. Red ones take about 20 minutes, others longer.', i: img('dal1'), timer: 20 },
      !has('onion') && (has('tomato') || has('sauce')) ? { ...tomatoStep(has, 2), h: `${has('tomato') ? 'Chop 2 and cook them in oil until soft, about 7 minutes' : 'Warm 1 cup in a pan'}. Add a teaspoon of spice for the last minute.` } : { t: 'Fry the onion', h: 'Slice 1 and fry it in oil until golden. Add a teaspoon of spice for the last minute.', i: img('onion1') },
      { t: 'Stir it together', h: `Add salt until it tastes right.${has('rice') ? ' Good with rice.' : ''}`, i: img('dal') }] },
  { id: 'chana', name: 'Quick Chickpea Curry', line: 'From a can to something great.', min: 25, glow: '224,112,30', needs: ['chickpeas', 'onion', ['tomato', 'sauce']], nice: ['herb', 'rice'],
    also: () => 'oil, salt and curry powder', steps: (has) => [
      { t: 'Fry the onion', h: 'Slice 1 and fry it in oil until golden. Add 2 teaspoons of curry powder for the last minute.', i: img('onion1') },
      { t: 'Add the rest', h: `${has('tomato') ? '3 chopped tomatoes' : '1 cup of tomato sauce'}, 1 can of drained chickpeas and a splash of water. Simmer for 10 minutes.`, i: img('chana1'), timer: 10 },
      { t: 'Taste and serve', h: has('rice') ? 'Add salt. Good with rice.' : 'Add salt until it tastes right.', i: img('chana') }] },
  { id: 'tacos', name: 'Warm Bean Tacos', line: 'Messy in the best way.', min: 15, glow: '206,70,90', needs: ['tortilla', 'beans', ['tomato', 'avocado', 'cheese']], nice: ['onion', 'herb'],
    also: () => 'oil and salt', steps: (has) => [
      { t: 'Heat the beans', h: 'Drain 1 can. Fry in a little oil until hot, and crush a few with a fork.', i: img('beans1') },
      { t: 'Fill and fold', h: `Warm the tortillas in a dry pan. Add beans${['tomato', 'avocado', 'cheese'].some(has) ? `, then ${list(['tomato', 'avocado', 'cheese'].filter(has))}` : ''}.`, i: img('tacos') }] },
  { id: 'ricebeans', name: 'Rice and Beans', line: 'Half the world eats this. Tonight, so do you.', min: 25, glow: '230,130,80', needs: ['rice', 'beans'], nice: ['onion', 'herb'],
    also: () => 'oil and salt', steps: (has) => [cookRice,
      { t: 'Heat the beans', h: `${has('onion') ? 'Fry half a chopped onion in oil until soft. Add' : 'Fry'} 1 can of drained beans until hot, with some salt.`, i: img('beans1') },
      { t: 'Put them together', h: has('herb') ? 'Beans on the rice, herbs on top.' : 'Beans on the rice.', i: img('ricebeans') }] },
  { id: 'tofu', name: 'Crispy Tofu Rice Bowl', line: 'Golden cubes. No sad tofu here.', min: 30, glow: '214,90,120', needs: ['tofu', 'rice'], nice: ['soy', 'carrot', 'broccoli', 'greenbeans'],
    also: () => 'oil and salt', steps: (has) => [cookRice,
      { t: 'Fry the tofu', h: 'Pat it dry and cut it in cubes. Fry in oil until golden on all sides, about 10 minutes.', i: img('tofu1'), timer: 10 },
      ...(['carrot', 'broccoli', 'greenbeans'].some(has) ? [{ t: 'Add the vegetables', h: `Chop the ${list(['carrot', 'broccoli', 'greenbeans'].filter(has).map((x) => NAMES[x]))} small. Fry for 5 minutes.`, i: img('veg1'), timer: 5 }] : []),
      { t: 'Fill the bowl', h: has('soy') ? 'Rice first, then a splash of soy sauce.' : 'Rice first. Salt the tofu well.', i: img('tofu') }] },
  { id: 'noodle', name: 'Everything Noodles', line: 'Whatever is in the drawer goes in the pan.', min: 15, glow: '70,130,220', needs: ['noodles', VEG], nice: ['soy'],
    also: () => 'oil and salt', steps: (has) => [
      { t: 'Boil the noodles', h: 'For as long as the packet says. Then drain them.', i: img('pasta1') },
      { t: 'Fry the vegetables', h: `Chop the ${veg(has)} small. Fry in oil for 5 minutes.`, i: img('veg1'), timer: 5 },
      { t: 'Toss it all together', h: has('soy') ? 'High heat, 1 minute, with a splash of soy sauce.' : 'High heat, 1 minute, with some salt.', i: img('noodle') }] },
  { id: 'tomegg', name: 'Tomato and Egg on Rice', line: 'A home classic across China, for good reason.', min: 25, glow: '90,180,110', needs: ['egg', 'tomato', 'rice'], nice: ['herb'],
    also: () => 'oil, salt, and a pinch of sugar', steps: () => [cookRice,
      { t: 'Scramble 3 eggs', h: "In oil, until they're just set. Take them out of the pan.", i: img('eggs2') },
      { t: 'Cook the tomatoes', h: 'Chop 2. Cook until soft, about 5 minutes, with salt and a pinch of sugar.', i: img('skillet1'), timer: 5 },
      { t: 'Bring it together', h: 'Stir the eggs back in. Spoon it over the rice.', i: img('tomegg') }] },
  { id: 'tuna', name: 'Tuna Rice Bowl', line: 'One can, one bowl, done.', min: 20, glow: '150,120,220', needs: ['tuna', 'rice'], nice: ['mayo', 'cucumber', 'soy'],
    also: (has) => has('mayo') || has('soy') ? 'nothing else' : 'oil and salt', steps: (has) => [cookRice,
      { t: 'Mix the tuna', h: `Drain 1 can. Stir in ${has('mayo') ? 'a spoonful of mayo' : has('soy') ? 'a little soy sauce' : 'a little oil and salt'}.`, i: img('tuna1') },
      { t: 'Fill the bowl', h: `Rice first, then the tuna${has('cucumber') ? ' and sliced cucumber' : ''}.`, i: img('tuna') }] },
  { id: 'avotoast', name: 'Smashed Avocado Toast', line: 'Five minutes, and it looks expensive.', min: 5, glow: '120,170,60', needs: ['avocado', 'bread'], nice: ['tomato', 'lemon'],
    also: () => 'salt', steps: (has) => [
      { t: 'Smash the avocado', h: `Cut it in half and take out the stone. Crush the inside with ${has('lemon') ? 'salt and lemon' : 'some salt'}.`, i: img('avo1') },
      { t: 'Toast the bread', h: '2 slices.', i: img('burger2') },
      { t: 'Spread it thick', h: has('tomato') ? 'Tomato on top.' : 'All of it. Be generous.', i: img('avotoast') }] },
  { id: 'jollof', name: 'Jollof-Style Tomato Rice', line: 'One pot, inspired by West Africa.', min: 45, glow: '230,80,40', needs: ['rice', 'onion', ['sauce', 'tomato']], nice: ['pepper', 'herb'],
    also: () => 'oil, salt, and chilli or curry powder', steps: (has) => [
      { t: 'Fry the onion', h: `Slice 1${has('pepper') ? ', and a pepper,' : ''} and fry in a pot with oil until golden.`, i: img('onion1') },
      { t: 'Cook it down', h: `Add ${has('sauce') ? '1 cup of tomato sauce' : '4 chopped tomatoes'} and a teaspoon of spice. Cook for 10 minutes.`, i: img('skillet1'), timer: 10 },
      { t: 'Add the rice', h: '1 cup of rice, 1 and a half cups of water, some salt. Lid on, low heat, 20 minutes. Add a splash if it dries out.', i: img('jollof1'), timer: 20 },
      { t: 'Rest, then serve', h: 'Leave the lid on for 5 more minutes.', i: img('jollof') }] },
  { id: 'kimchi', name: 'Kimchi Fried Rice', line: 'Loud, spicy, and topped with an egg.', min: 25, glow: '224,80,40', needs: ['kimchi', 'rice', 'egg'], nice: ['soy'],
    also: (has) => has('soy') ? 'oil' : 'oil and salt', steps: (has) => [cookRice,
      { t: 'Fry the kimchi', h: `Chop a big handful and fry it in oil for 3 minutes. Toss in the rice${has('soy') ? ' and a little soy sauce' : ''}.`, i: img('kimchi1') },
      { t: 'Add a fried egg', h: 'Fry it in the same pan until the white is set.', i: img('kimchi') }] },
].map((d) => ({ also: () => 'oil, salt and pepper', ...d, img: img(d.id) }));

export const any = (n) => [].concat(n);

// "Contains" line, from the foods this dish would use right now.
export function containsFor(d, has) {
  const used = [...d.needs.flatMap((n) => { const h = any(n).filter(has); return h.length ? h : any(n); }), ...d.nice.filter(has)];
  const tags = new Set(used.flatMap((id) => TAGS[id] || []));
  return list([['egg', 'egg'], ['milk', 'milk'], ['wheat', 'wheat'], ['soy', 'soy'], ['sesame', 'sesame'], ['fish', used.includes('kimchi') ? 'usually fish or shrimp' : 'fish']].filter(([t]) => tags.has(t)).map(([, w]) => w));
}

// Dishes you can make now come first, and those that use the most from the fridge lead.
// If there are fewer than 8, the closest ones fill the gap, so the menu is never empty.
// Anything with a food the person doesn't eat is left out.
export function menuFor(ids, avoid = []) {
  const have = new Set(ids.filter((id) => eats(id, avoid)));
  const all = DISHES.map((d) => ({ ...d, needs: d.needs.map((n) => any(n).filter((id) => eats(id, avoid))), nice: d.nice.filter((id) => eats(id, avoid)) }))
    .filter((d) => d.needs.every((n) => n.length))
    .map((d) => ({ ...d, missing: d.needs.filter((n) => !n.some((x) => have.has(x))) }));
  const fresh = (d) => [...d.needs, ...d.nice.map((x) => [x])].filter((n) => n.some((x) => have.has(x) && !CUPBOARD.includes(x))).length;
  all.sort((a, b) => a.missing.length - b.missing.length || fresh(b) - fresh(a) || a.min - b.min);
  const ready = all.filter((d) => !d.missing.length), one = all.filter((d) => d.missing.length === 1), share = (d) => d.missing.length / d.needs.length;
  const near = one.slice(0, Math.max(0, 8 - ready.length)), out = [...ready, ...near];
  return out.length >= 3 ? out : [...out, ...all.filter((d) => d.missing.length > 1).sort((a, b) => a.missing.length - b.missing.length || share(a) - share(b)).slice(0, 3 - out.length)];
}

// Up to 3 questions: only about unsure foods that could add an ingredient we don't have yet,
// starting with the ones that open up the most dishes.
export function questionsFor(foods, ids, avoid = []) {
  const have = new Set(ids), asked = new Set(), out = [];
  const met = (n, id) => any(n).some((x) => x === id || have.has(x));
  const worth = (id) => DISHES.reduce((s, d) => {
    const helps = d.needs.some((n) => any(n).includes(id) && !any(n).some((x) => have.has(x)));
    return s + (helps ? (d.needs.every((n) => met(n, id)) ? 4 : 1) : d.nice.includes(id) ? .2 : 0);
  }, 0);
  for (const f of foods) {
    if (f.sure || !f.box) continue;
    const useful = [...new Set(f.guesses.map(idFor).filter((id) => id && !have.has(id) && eats(id, avoid)))];
    const w = Math.max(0, ...useful.map(worth));
    if (w >= 1) out.push({ food: f, useful, worth: w });
  }
  return out.sort((a, b) => b.worth - a.worth).filter((q) => {
    const fresh = q.useful.some((id) => !asked.has(id));
    q.useful.forEach((id) => asked.add(id));
    return fresh;
  }).slice(0, 3).map((q) => q.food);
}
