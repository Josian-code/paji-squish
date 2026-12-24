// Recipes use model keys. The last two entries give the proportion of
// the second ingredient and the solids fraction within this family.
const fillings = {
  paw: ['莓酱奶霜', 'cream', 0xfff2da, 0xc30e42, 41, 86],
  toast: ['咸黄油霜', 'ice', 0xffe8ac, 0xe69c36, 25, 90],
  ring: ['海盐糖酥', 'flaky', 0xffdc91, 0x0, 0, 45],
  peach: ['蜜桃流心', 'nectar', 0xff8273, 0xffce98, 26, 29],
  egg: ['咸蛋黄沙', 'yolk', 0xff8e0b, 0xffd83c, 24, 71],
  avo: ['牛油果泥', 'clay', 0xb5d94d, 0xf7ea81, 25, 92],
  lemon: ['柠檬清汁', 'juice', 0xffd921, 0x0, 0, 6],
  lychee: ['荔枝冰晶', 'slush', 0xfff9da, 0xffa5b8, 17, 63],
  tomato: ['沙瓤茄肉', 'pulp', 0xba0015, 0xff3832, 44, 57],
  bun: ['热奶黄沙', 'yolk', 0xffb523, 0xffe389, 38, 78],
  pudding: ['焦糖奶冻', 'custard', 0xffe692, 0x97461b, 22, 72],
  grape: ['青提啵啵', 'gel', 0xb7ec44, 0xfcfca1, 20, 52],
  berry: ['草莓冰酪', 'shake', 0xf31c46, 0xfff1d5, 33, 76],
  chicken: ['熔岩芝士', 'cheese', 0xffa712, 0xfff3a3, 27, 80],
  durian: ['榴莲蓉', 'clay', 0xffd24a, 0xfff5b4, 38, 98],
  ramen: ['香酥面屑', 'flaky', 0xe79926, 0x0, 0, 72],
  melon: ['西瓜冰沙', 'slush', 0xf83445, 0xffc09e, 22, 44],
  kiwi: ['奇异果蓉', 'pulp', 0x87bc24, 0xdff776, 31, 78],
  ruby: ['石榴籽汁', 'nectar', 0xc60a38, 0xff4b68, 29, 26],
  mango: ['芒果厚浆', 'pulp', 0xffa513, 0xffe067, 30, 86],
  soda: ['白桃汽泡', 'fizz', 0xfa657d, 0xfff0bd, 32, 21],
  dairy: ['鲜牛奶昔', 'shake', 0xfff9e5, 0xdabad0, 13, 59],
  cacao: ['海盐脆巧', 'snap', 0x6e321e, 0x0, 0, 86],
  ice: ['覆莓碎冰', 'frost', 0xb40956, 0x0, 0, 82],
  sushi: ['米粒鱼籽', 'rice', 0xfff2d1, 0xf6781a, 21, 88],
  soap: ['桂花泡沫', 'foam', 0xfce59f, 0xfffaf4, 45, 46],
  waffle: ['枫糖奶油', 'cream', 0xffe699, 0xb96120, 30, 75],
  hoop: ['橙子布丁', 'custard', 0xffb441, 0xffe9a3, 19, 71],
  puddle: ['青柠奶泡', 'foam', 0xd9f79b, 0xfffbe8, 47, 61],
  bokchoi: ['奶油菜心', 'cream', 0xfffbda, 0xb4dc7b, 24, 88],
  mikan: ['蜜柑冻', 'gel', 0xff9322, 0xffdf5d, 25, 63],
  giggle: ['香蕉布丁', 'custard', 0xffe688, 0xe9a148, 24, 85],
  meadow: ['酸奶冰昔', 'shake', 0xfffbea, 0x9fd77d, 19, 64],
  hiss: ['橘子软糖', 'taffy', 0xffa23a, 0xfff4cc, 37, 68],
  mochi: ['棉花奶泡', 'foam', 0xffe9db, 0xffffff, 21, 85],
  orbit: ['星云冰粒', 'frost', 0x6dc6f6, 0x0, 0, 60],
  sodaPop: ['桃味冰霜', 'ice', 0xff9aaf, 0xfff4ca, 37, 69],
  cocoa: ['可可旋奶', 'cream', 0x713a29, 0xfff2d9, 49, 92],
  polar: ['草莓奶冻', 'custard', 0xfff6e0, 0xf54976, 33, 73],
  decree: ['金砂脆片', 'snap', 0xedac53, 0x0, 0, 77],
  puff: ['面包奶酱', 'cream', 0xffe5a5, 0xfffbf2, 39, 68],
  tide: ['海盐汽泡', 'fizz', 0x6eccfc, 0xfff9f2, 35, 52],
  hop: ['跳跳糖碎', 'snap', 0xffea97, 0x0, 0, 89],
  bilberry: ['蓝莓果酱', 'pulp', 0x543298, 0x9426a0, 37, 72],
  glacier: ['汽水碎冰', 'frost', 0xa4f1ff, 0x0, 0, 69],
  croissant: ['起酥薄片', 'flaky', 0xf0af47, 0x0, 0, 36],
  boba: ['黑糖冰咖', 'frappe', 0xc98a61, 0xffeac6, 43, 68],
  palmier: ['焦糖酥屑', 'flaky', 0xdf9130, 0x0, 0, 55],
  scallop: ['珠光凝露', 'nectar', 0xfff6dc, 0xe5bcfa, 19, 49],
  rainbow: ['彩虹云泡', 'foam', 0x87dfff, 0xff82b5, 45, 72],
  wafer: ['榛巧薄脆', 'flaky', 0x99512d, 0x0, 0, 81],
  eggtart: ['蛋奶凝乳', 'yolk', 0xffd659, 0xfff5c6, 32, 88],
  dango: ['樱花糯心', 'mochi', 0xffacbb, 0xfff8d6, 43, 75],
  crab: ['蟹黄细沙', 'yolk', 0xff9a28, 0xe55219, 31, 81],
  limepop: ['青柠冰片', 'frost', 0x95ed7a, 0x0, 0, 87],
  macaron: ['杏仁细酥', 'flaky', 0xff97a6, 0x0, 0, 58],
  honeycomb: ['蜂蜜糖丝', 'taffy', 0xffab09, 0xffdb4a, 27, 54],
  marble: ['海盐苏打', 'fizz', 0x4ccafa, 0xddfcfa, 26, 14],
  roll: ['千层脆卷', 'flaky', 0xffc676, 0x0, 0, 74],
  sesame: ['芝麻糯浆', 'mochi', 0x383035, 0xf1dbc3, 30, 93],
  popsheet: ['跳糖冰片', 'frost', 0xa181ee, 0x0, 0, 99],
  hollows: ['琥珀糖浆', 'taffy', 0xe88607, 0xffed89, 22, 60],
  pudcup: ['奶盖双拼', 'custard', 0xffe6c0, 0xbd743e, 28, 64],
  mineral: ['海盐泡沫', 'foam', 0x77e5d6, 0xe5f5fc, 46, 42],
  cone: ['薄荷雪糕', 'ice', 0x92e9bf, 0xfffce5, 34, 92],
  citrus: ['橙肉软冻', 'gel', 0xff8606, 0xffce33, 36, 68],
  popbag: ['爆米花酥', 'flaky', 0xffe1a0, 0x0, 0, 47],
  braid: ['双色扭糖', 'taffy', 0xff576e, 0xfbf4ba, 49, 96],
  coco: ['椰乳软冻', 'custard', 0xfffbe9, 0xe1cb94, 14, 44],
  inkling: ['紫芋麻薯', 'mochi', 0x9362b9, 0xefd8fd, 37, 80],
  sunnyduck: ['橙子汽泡', 'fizz', 0xff9912, 0xfff2ac, 28, 36],
  ricebunny: ['糯米乳心', 'mochi', 0xfff9ed, 0xffa4b9, 35, 97],
  breadpup: ['面包脆粒', 'flaky', 0xd78737, 0x0, 0, 43],
  frostbird: ['蓝莓冰屑', 'frost', 0x77caff, 0x0, 0, 76],
  peachnewt: ['桃桃奶昔', 'shake', 0xff768f, 0xfff5de, 47, 77],
  milkseal: ['牛乳泡沫', 'foam', 0xfffbee, 0x9fddf3, 18, 69],
  bubblefish: ['海洋汽泡', 'fizz', 0x32cadd, 0xf6ffd4, 33, 48],
  stackburger: ['双层芝士', 'cheese', 0xffa719, 0xfff2a9, 37, 86],
  pizzapie: ['番茄芝士', 'cheese', 0xffe68c, 0xdb4117, 33, 69],
  pretzel: ['黄油碎酥', 'flaky', 0xe68a25, 0x0, 0, 65],
  melonpan: ['菠萝冰油', 'ice', 0xffd86d, 0xfff4ab, 38, 81],
  yolk: ['溏心蛋黄', 'yolk', 0xff9009, 0xffe459, 16, 39],
  frank: ['咸香脆粒', 'flaky', 0xdfa052, 0x0, 0, 68],
  onigiri: ['梅心米粒', 'rice', 0xfff2dc, 0xd93d50, 20, 94],
  gyoza: ['鲜虾糯馅', 'mochi', 0xfff0c7, 0xff9876, 40, 74],
  pitaya: ['火龙果籽泥', 'pulp', 0xfff6db, 0xf24d81, 16, 70],
  pine: ['金钻菠萝汁', 'juice', 0xffd12d, 0xff9103, 31, 22],
  pomelo: ['红柚果粒', 'nectar', 0xf87159, 0xffc99a, 36, 43],
  sourcherry: ['樱桃冻', 'gel', 0xc60834, 0xff5a62, 41, 59],
  cactus: ['青瓜泡泡', 'foam', 0x83d956, 0xfff598, 37, 49],
  cloudpop: ['彩虹奶泡', 'foam', 0xffafcc, 0x99ddff, 42, 78],
  planet: ['葡萄汽泡', 'fizz', 0x953cda, 0xf199ff, 30, 41],
  mush: ['香草奶冻', 'custard', 0xfff1ca, 0xeb7750, 24, 79],
  starwand: ['星星软糖', 'taffy', 0xffbd44, 0xfffbc4, 32, 84],
  pearljar: ['许愿汽珠', 'fizz', 0x6dbdff, 0xfdc7ff, 43, 48],
  cola: ['冰橙可乐', 'fizz', 0x983b0c, 0xff8b0c, 34, 26],
  matcha: ['草莓抹茶冰', 'frappe', 0x98b338, 0xef2d54, 47, 90],
  sakuracake: ['草莓大福', 'mochi', 0xfff6e8, 0xc20b35, 42, 73],
  berrybar: ['脆巧莓冰', 'ice', 0xffcccf, 0x683725, 32, 95],
  jellykey: ['九味果冻', 'gel', 0xfc5888, 0x0, 0, 76],
}
const custom = [
  null,
  ['纯脆', 'snap', 0xf1c186, 0, 0, 75],
  ['橡皮泥', 'clay', 0xa574d4, 0, 0, 96],
  ['稀泥', 'pulp', 0xd87838, 0, 0, 50],
  ['弹弹果冻', 'gel', 0xed2856, 0, 0, 67],
  ['奶油泥', 'cream', 0xfff7e4, 0xc61748, 34, 84],
  ['拉丝糖', 'taffy', 0xf8aa26, 0xffecd0, 38, 92],
  ['汽泡冻', 'fizz', 0x5ad8df, 0xe4ffed, 23, 39],
  ['草莓奶昔', 'shake', 0xffebd5, 0xcb0938, 45, 63],
  ['香草雪糕', 'ice', 0xffedc0, 0xa34418, 23, 90],
  ['咖啡冰沙', 'frappe', 0xb67849, 0xffefd4, 38, 78],
  ['清果汁', 'juice', 0xffaa0b, 0, 0, 9],
]
// Solver, free liquid, grain strength, cohesion, ridge lift, jet length, recoil.
const base = {
  flaky: [1, 0, 0, 0, 0, 0, 0],
  snap: [1, 0, 0, 0, 0, 0, 0],
  frost: [1, 0, 0, 0, 0, 0, 0],
  rice: [2, 0, 0.94, 0.58, 0.73, 0.77, 0.04],
  clay: [2, 0, 0.11, 0.98, 1.02, 0.6, 0.02],
  juice: [3, 0.94, 0, 0.04, 0.08, 1.31, 0],
  nectar: [3, 0.48, 0.18, 0.27, 0.43, 1.11, 0.01],
  pulp: [3, 0.19, 0.65, 0.55, 0.71, 0.97, 0.01],
  slush: [3, 0.18, 1, 0.51, 0.89, 0.93, 0.02],
  gel: [4, 0, 0, 0.52, 0.59, 1.14, 0.95],
  custard: [4, 0, 0, 0.71, 0.83, 0.91, 0.48],
  yolk: [5, 0.09, 0.36, 0.65, 0.79, 0.94, 0.04],
  cream: [5, 0, 0.09, 0.86, 1.31, 0.74, 0.09],
  shake: [5, 0.13, 0.23, 0.69, 1.13, 0.96, 0.05],
  ice: [5, 0, 0.68, 0.97, 1.44, 0.57, 0.03],
  frappe: [5, 0.055, 0.98, 0.81, 1.19, 0.85, 0.035],
  cheese: [6, 0, 0.01, 0.8, 1.03, 0.87, 0.15],
  taffy: [6, 0, 0, 0.76, 0.88, 1.13, 0.27],
  mochi: [6, 0, 0.09, 0.93, 1.31, 0.74, 0.15],
  foam: [7, 0, 0.17, 0.69, 0.96, 0.95, 0.32],
  fizz: [7, 0.38, 0, 0.34, 0.52, 1.35, 0.43],
}
const clip = (x) => Math.max(0, Math.min(1, x))
export function fillingFor(id, f, recipe) {
  const [label, type, primary, accent, ratio, density] = custom[f.flavor] || fillings[id]
  const [mode, liquid, grain, bond, fold, jet, bounce] = base[type]
  const h = f.hard - 3
  const solids = clip(density * 0.01 + h * 0.075)
  let water = clip(liquid * (1 - h * 0.14) + (mode === 3 ? (0.52 - solids) * 0.34 : 0))
  let slush = clip(grain * (0.54 + 0.62 * solids))
  if (f.flavor === 3) {
    water = [0, 0.84, 0.49, 0.21, 0.06, 0.01][f.hard]
    slush = [0, 0, 0.09, 0.26, 0.7, 1][f.hard]
  }
  const cohesion = clip(
    bond * (0.67 + 0.46 * solids) + (recipe && !f.flavor ? recipe.thread * 0.046 : 0),
  )
  // Coarse solids jam under compression. Fat crystals in ice cream yield
  // before an ice chip, and soft fruit pulp shears more easily than rice.
  const grains = clip(
    slush *
      (type === 'ice'
        ? 0.72
        : type === 'yolk'
          ? 0.86
          : type === 'shake'
            ? 0.45
            : type === 'rice'
              ? 0.84
              : type === 'pulp'
                ? 0.92
                : 1) -
      0.09,
  )
  return {
    label,
    type,
    primary,
    accent,
    ratio,
    mode,
    water,
    slush,
    cohesion,
    solids,
    grains,
    fold: fold * (0.71 + 0.45 * solids),
    jet: jet * (1.19 - 0.32 * solids),
    bounce,
    milk: mode === 5 || type === 'custard' || type === 'mochi' || type === 'foam',
    ribbon: ['mochi', 'cream', 'frappe', 'ice', 'shake', 'cheese', 'taffy'].includes(type),
  }
}
