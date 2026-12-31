/**
 * Two different voices, split on purpose.
 *
 * The card itself is English. The small line under the reward name is one plain
 * sentence per state, never Arabic, whatever the language toggle does.
 *
 * The banner that flashes at the top of the card right after a stamp is the one
 * place with Egyptian Arabic: playful, nine lines per state, picked by a seed so
 * it never changes while it is on screen. Errors and a refused stamp stay plain.
 */
import type { BusinessCategory } from "./shop-extras";

export type CardMessageState = "collecting" | "oneLeft" | "ready" | "used";

/** How Egyptians count stamps out loud. */
export function stampsAr(n: number): string {
  if (n === 1) return "ختم واحد";
  if (n === 2) return "ختمين";
  if (n >= 3 && n <= 10) return `${n} أختام`;
  return `${n} ختم`;
}

/**
 * The unit word for a count: one stamp, four stamps, one point, four points.
 * Every line that puts a number next to the unit uses this, so a count of 1
 * never reads "1 stamps".
 */
export function unitWord(n: number, unit: "stamps" | "points"): string {
  const one = Math.round(Number(n)) === 1;
  if (unit === "points") return one ? "point" : "points";
  return one ? "stamp" : "stamps";
}

/** "1 more stamp" / "4 more stamps", or the same in points. */
function moreUnitsEn(n: number, unit: "stamps" | "points"): string {
  return `${n} more ${unitWord(n, unit)}`;
}

/** The state the card is in, from the count alone. */
export function cardMessageState(
  stamps: number,
  target: number
): CardMessageState {
  if (stamps >= target) return "ready";
  if (target - stamps === 1) return "oneLeft";
  return "collecting";
}

/** "فاضل 4 أختام" / "فاضل نقطتين", in the card's own language. */
function moreUnitsAr(n: number, unit: "stamps" | "points"): string {
  if (unit === "stamps") return `فاضل ${stampsAr(n)}`;
  if (n === 1) return "فاضل نقطة واحدة";
  if (n === 2) return "فاضل نقطتين";
  if (n >= 3 && n <= 10) return `فاضل ${n} نقط`;
  return `فاضل ${n} نقطة`;
}

/**
 * The one line under the reward name, in the card's language. `left` is how
 * many stamps or points are still missing. Never a mix: an Arabic card gets an
 * Arabic line here, an English card an English one.
 */
export function cardLine(
  state: CardMessageState,
  left: number,
  unit: "stamps" | "points" = "stamps",
  lang: "en" | "ar" = "en"
): string {
  if (lang === "ar") {
    if (state === "ready") return "مكافأتك جاهزة";
    if (state === "used") return "استخدمت المكافأة، ابدأ من جديد";
    return moreUnitsAr(Math.max(0, left), unit);
  }
  if (state === "ready") return "Your reward is ready";
  if (state === "used") return "Reward used, start again";
  return moreUnitsEn(Math.max(0, left), unit);
}

type Line = (left: number) => string;

/** Arabic-Indic digits, so a banner line reads like the owner wrote it. */
const AR_DIGITS = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];
function arNum(n: number): string {
  return String(Math.max(0, Math.round(n))).replace(
    /\d/g,
    (d) => AR_DIGITS[Number(d)]
  );
}

/** "ختم واحد" / "ختمين" / "٥ أختام" / "١٢ ختم" - the banner's own plural. */
function stampsArBanner(n: number): string {
  if (n === 1) return "ختم واحد";
  if (n === 2) return "ختمين";
  if (n >= 3 && n <= 10) return `${arNum(n)} أختام`;
  return `${arNum(n)} ختم`;
}

const toastCollecting: Line[] = [
  (left) => `فاضل ${stampsArBanner(left)} وتخش على الهدية 🎁`,
  (left) => `${stampsArBanner(left)} كمان يا معلم وتبقى جاهز 💪`,
  (left) => `متبصش للساعة، فاضل ${stampsArBanner(left)} بس ⏰`,
  (left) => `فاضل ${stampsArBanner(left)}، اصبر يعم مش بعيد 😌`,
  (left) => `${stampsArBanner(left)} وتقول وداعاً للفقر 💸`,
  (left) => `لسه ${stampsArBanner(left)}، اتحمل شوية 🫡`,
  (left) => `فاضل ${stampsArBanner(left)} والدنيا لسه بخير 🌤️`,
  (left) => `${stampsArBanner(left)} وتصبح من الكبار 👑`,
  (left) => `فاضل ${stampsArBanner(left)}، خد نفسك كده 😮‍💨`,
  (left) => `${stampsArBanner(left)} وتبقى انت اللي بتاخد مش بتدي 🤲`,
  (left) => `فاضل ${stampsArBanner(left)} ومش هنطول عليك ⏳`,
  (left) => `${stampsArBanner(left)} وتدخل نادي المشاهير 🌟`,
  (left) => `فاضل ${stampsArBanner(left)}، استحمل بقى 😅`,
  (left) => `${stampsArBanner(left)}، متزعلش يعم 🤗`,
  (left) => `فاضل ${stampsArBanner(left)}، اصبر واصبر 🧘`,
  (left) => `${stampsArBanner(left)} وتبقى جاهز يا بطل 🦸`,
  (left) => `فاضل ${stampsArBanner(left)}، مفيش أسهل من كده 👌`,
  (left) => `${stampsArBanner(left)} وتاخد اللي نفسك فيه 😋`,
  (left) => `فاضل ${stampsArBanner(left)}، متستعجلش 🐢`,
  (left) => `${stampsArBanner(left)} وهنبسطك بجد 🎈`,
  (left) => `فاضل ${stampsArBanner(left)} وتبقى من أولاد الأصول 🤝`,
  (left) => `${stampsArBanner(left)} وانت في السليم ✅`,
  (left) => `فاضل ${stampsArBanner(left)}، خليها على الله 🕊️`,
  (left) => `${stampsArBanner(left)} وتاخد حاجة تفتخر بيها 🏅`,
  (left) => `فاضل ${stampsArBanner(left)}، صبرك ده هيطلع مكسب 📈`,
  (left) => `${stampsArBanner(left)} وتقولهم أنا جبتها 🗣️`,
  (left) => `فاضل ${stampsArBanner(left)}، الهدية مستنياك مش هتطير 🎀`,
  (left) => `${stampsArBanner(left)} وكله يبقى تمام 👍`,
  (left) => `فاضل ${stampsArBanner(left)}، انت قربت خلاص 🔥`,
  (left) => `فاضل ${stampsArBanner(left)} وتخش التاريخ 📜`,
  (left) => `فاضل ${stampsArBanner(left)} وتاخد اللي انت عايزه 🛍️`,
];

const toastReady: Line[] = [
  () => "خلصت! تعالى خد حقك 🎉",
  () => "الهدية استوت يا وحش، تعالى كلها 😋",
  () => "جبت آخر ختم، تعالى استلم 🏆",
  () => "الهدية مستنياك من امبارح 🎁",
  () => "تعالى خدها قبل ما تبرد ☕",
  () => "خلاص يا وحش، هات ايدك 🤝",
  () => "الهدية ساحت على النار، تعالى 🔥",
  () => "الهدية جاهزة يا معلم، تعالى ✅",
  () => "خد حقك يا وحش 💪",
  () => "خلاص، انت رسمي بقيت من الكبار، تعالى 👑",
  () => "الهدية على النار، متتأخرش ⏰",
  () => "جبتها! تعالى استلم 🥳",
  () => "مبروك يا بطل، تعالى خد حقتك 🎊",
  () => "الهدية مستنياك، متتأخرش عليها 🔔",
];

const toastUsed: Line[] = [
  () => "خدت حقك، يلا من أول وجديد 🔄",
  () => "خلصت اللفة، رجعنا للصفر 🔁",
  () => "اتفضلت يا باشا، نبدأ تاني 😎",
  () => "خدت الهدية ونسيتنا، يلا من تاني 😄",
  () => "خلصنا اللفة، الجولة الجديدة ببلاش 🎈",
  () => "اتفضلت يا باشا، ارجع اتعذب تاني 😅",
  () => "رجعنا من الأول، الدنيا كده 🌍",
  () => "خدت حقك وخلاص، يلا من تاني 👍",
  () => "خلصنا، الجولة الجديدة ببلاش 🎟️",
  () => "رجعنا للصفر، يلا نجمع تاني 🔢",
  () => "اتفضلت، الجولة الجاية عليك ☕",
  () => "خلصت اللفة، يلا من أول 🚀",
  () => "خدت الهدية، ارجع جمع تاني 🛒",
  () => "رجعنا للصفر، ولسه الدنيا بخير 🌤️",
];

/** "نقطة واحدة" / "نقطتين" / "٥ نقط" / "١٢ نقطة" - the points banner's own count. */
function pointsArBanner(n: number): string {
  if (n === 1) return "نقطة واحدة";
  if (n === 2) return "نقطتين";
  if (n >= 3 && n <= 10) return `${arNum(n)} نقط`;
  return `${arNum(n)} نقطة`;
}

// A points card counts points, so its banner counts points. Same voice, the
// other unit: the stamp pools say "ختم" and would be wrong on a points card.
const toastCollectingPoints: Line[] = [
  (left) => `فاضل ${pointsArBanner(left)} وتاخد اللي نفسك فيه 😋`,
  (left) => `${pointsArBanner(left)} كمان وتدخل التاريخ 📜`,
  (left) => `متبصش للساعة، فاضل ${pointsArBanner(left)} بس ⏰`,
  (left) => `فاضل ${pointsArBanner(left)}، اصبر يعم مش بعيد 😌`,
  (left) => `${pointsArBanner(left)} وتقول وداعاً للفقر 💸`,
  (left) => `لسه ${pointsArBanner(left)}، اتحمل شوية 🫡`,
  (left) => `فاضل ${pointsArBanner(left)} والدنيا لسه بخير 🌤️`,
  (left) => `${pointsArBanner(left)} وتصبح من الكبار 👑`,
  (left) => `فاضل ${pointsArBanner(left)}، خد نفسك كده 😮‍💨`,
  (left) => `${pointsArBanner(left)} وتبقى انت اللي بتاخد مش بتدي 🤲`,
  (left) => `فاضل ${pointsArBanner(left)} ومش هنطول عليك ⏳`,
  (left) => `${pointsArBanner(left)} وتدخل نادي المشاهير 🌟`,
  (left) => `فاضل ${pointsArBanner(left)}، استحمل بقى 😅`,
  (left) => `${pointsArBanner(left)} وتبقى جاهز يا بطل 🦸`,
  (left) => `فاضل ${pointsArBanner(left)}، مفيش أسهل من كده 👌`,
  (left) => `${pointsArBanner(left)} وتاخد حاجة تفتخر بيها 🏅`,
  (left) => `فاضل ${pointsArBanner(left)}، صبرك ده هيطلع مكسب 📈`,
  (left) => `${pointsArBanner(left)} وكله يبقى تمام 👍`,
  (left) => `فاضل ${pointsArBanner(left)}، انت قربت خلاص 🔥`,
  (left) => `${pointsArBanner(left)} وتخش التاريخ 🏛️`,
];

const toastReadyPoints: Line[] = [
  () => "النقط كملت! تعالى خد حقك 🎉",
  () => "الهدية استوت يا وحش، تعالى كلها 😋",
  () => "جبت آخر نقطة، تعالى استلم 🏆",
  () => "الهدية مستنياك من امبارح 🎁",
  () => "تعالى خدها قبل ما تبرد ☕",
  () => "خلاص يا وحش، هات ايدك 🤝",
  () => "الهدية جاهزة يا معلم، تعالى ✅",
  () => "خد حقك يا وحش 💪",
  () => "مبروك يا بطل، تعالى خد حقتك 🎊",
  () => "الهدية على النار، متتأخرش ⏰",
  () => "النقط خلصت لصالحك، تعالى 🥳",
];

// One stamp left is the same collecting voice: the lines carry the count, and
// "ختم واحد" reads right there.
const TOAST_POOLS: Record<CardMessageState, Line[]> = {
  collecting: toastCollecting,
  oneLeft: toastCollecting,
  ready: toastReady,
  used: toastUsed,
};

const TOAST_POOLS_POINTS: Record<CardMessageState, Line[]> = {
  collecting: toastCollectingPoints,
  oneLeft: toastCollectingPoints,
  ready: toastReadyPoints,
  used: toastUsed,
};

/**
 * Infer a card's primary language from its own reward name (falling back to the
 * shop name). Used when sending wallet notifications outside a browser session.
 */
export function detectCardLang(input: {
  rewardLabel?: string | null;
  shopName?: string | null;
}): "en" | "ar" {
  const reward = String(input.rewardLabel || "").trim();
  if (/[\u0600-\u06FF]/.test(reward)) return "ar";
  if (/[A-Za-z]/.test(reward)) return "en";
  const shop = String(input.shopName || "").trim();
  if (/[\u0600-\u06FF]/.test(shop)) return "ar";
  return "en";
}

// English toast pools, matching the unit the card actually counts.
const toastCollectingEnStamps: Line[] = [
  (left) => `${left} more ${unitWord(left, "stamps")} to unlock your reward 🎁`,
  (left) => `Stamp added! ${left} more ${unitWord(left, "stamps")} to go ✨`,
  (left) => `Nice! Only ${left} more ${unitWord(left, "stamps")} left 🔥`,
];

const toastCollectingEnPoints: Line[] = [
  (left) => `${left} more ${unitWord(left, "points")} to unlock your reward 🎁`,
  (left) => `Points added! ${left} more ${unitWord(left, "points")} to go ✨`,
  (left) => `Nice! Only ${left} more ${unitWord(left, "points")} left 🔥`,
];

const toastReadyEnStamps: Line[] = [
  () => "Your card is full — your reward is ready! 🎉",
  () => "You made it! Claim your reward on your next visit 🏆",
];

const toastReadyEnPoints: Line[] = [
  () => "Points goal reached — your reward is ready! 🎉",
  () => "You made it! Claim your reward on your next visit 🏆",
];

const toastUsedEn: Line[] = [
  () => "Reward redeemed — a fresh cycle has started! 🔄",
  () => "Enjoy your reward! Ready to earn again ✨",
];

const TOAST_POOLS_EN_STAMPS: Record<CardMessageState, Line[]> = {
  collecting: toastCollectingEnStamps,
  oneLeft: toastCollectingEnStamps,
  ready: toastReadyEnStamps,
  used: toastUsedEn,
};

const TOAST_POOLS_EN_POINTS: Record<CardMessageState, Line[]> = {
  collecting: toastCollectingEnPoints,
  oneLeft: toastCollectingEnPoints,
  ready: toastReadyEnPoints,
  used: toastUsedEn,
};

/**
 * The banner shown right after a stamp or a redeem. Same seed in, same words
 * out, so it does not flicker while it is on screen. Pass the line shown last
 * and it will not come back a second time in a row.
 */
export function toastLine(
  state: CardMessageState,
  left: number,
  seed: number,
  avoid?: string | null,
  unit: "stamps" | "points" = "stamps",
  lang: "en" | "ar" = "ar"
): string {
  const pool =
    lang === "en"
      ? unit === "points"
        ? TOAST_POOLS_EN_POINTS[state]
        : TOAST_POOLS_EN_STAMPS[state]
      : unit === "points"
        ? TOAST_POOLS_POINTS[state]
        : TOAST_POOLS[state];
  const count = Math.max(0, left);
  const index = Math.abs(Math.floor(seed)) % pool.length;
  const first = pool[index](count);
  if (!avoid || first !== avoid || pool.length < 2) return first;
  return pool[(index + 1) % pool.length](count);
}

const NEARBY_COPY: Record<
  BusinessCategory,
  {
    arEarn: (shop: string, branch: string) => string;
    arReady: (shop: string, branch: string, reward: string) => string;
    enEarn: (shop: string, branch: string) => string;
    enReady: (shop: string, branch: string, reward: string) => string;
    emoji: string;
  }
> = {
  cafe: {
    emoji: "☕",
    arEarn: (s, b) => `يا باشا إنت عدّيت جنب ${s}${b} — خش اظبط مزاجك بقهوة وجمّع ختمك! ☕🔥`,
    arReady: (s, b, r) => `يا معلم إنت جنب ${s}${b} ومكافأتك (${r}) مستنياك — تعالى استلم! 🎉☕`,
    enEarn: (s, b) => `You're near ${s}${b} — pop in for a coffee and scan your card! ☕`,
    enReady: (s, b, r) => `You're near ${s}${b} — your reward (${r}) is ready! 🎉☕`,
  },
  restaurant: {
    emoji: "🍔",
    arEarn: (s, b) => `جعت ولا إيه؟ 😋 إنت قريب من ${s}${b} — خش اطلب وجمّع ختمك! 🍔🔥`,
    arReady: (s, b, r) => `جعت؟ إنت جنب ${s}${b} ومكافأتك (${r}) جاهزة — تعالى استلمها! 🎉🍔`,
    enEarn: (s, b) => `Hungry? You're near ${s}${b} — drop in and scan your card! 🍔`,
    enReady: (s, b, r) => `You're near ${s}${b} — your reward (${r}) is ready to claim! 🎉🍔`,
  },
  barber: {
    emoji: "💈",
    arEarn: (s, b) => `عدّيت جنب ${s}${b} — وقت التظبيطة والحلاقة الرايقة، خش وجمّع ختمك! 💈✂️`,
    arReady: (s, b, r) => `إنت جنب ${s}${b} ومكافأتك (${r}) جاهزة — تعالى اظبط طلتك واستلمها! 💈🎉`,
    enEarn: (s, b) => `Near ${s}${b}? Time for a fresh cut — drop in and scan your card! 💈`,
    enReady: (s, b, r) => `You're near ${s}${b} — your reward (${r}) is ready! 💈🎉`,
  },
  salon: {
    emoji: "💅",
    arEarn: (s, b) => `نورتي المنطقة! ✨ إنتِ قريبة من ${s}${b} — عدّي دلّعي نفسك وجمّعي ختمك! 💅🌸`,
    arReady: (s, b, r) => `إنتِ جنب ${s}${b} ومكافأتك (${r}) مستنياكي — تعالى استلميها! 🎉💅`,
    enEarn: (s, b) => `You're near ${s}${b} — treat yourself and scan your card! 💅✨`,
    enReady: (s, b, r) => `You're near ${s}${b} — your reward (${r}) is ready! 🎉💅`,
  },
  car_wash: {
    emoji: "🚗",
    arEarn: (s, b) => `عربيتك محتاجة تلميعة؟ ✨ إنت قريب من ${s}${b} — خش اغسلها وجمّع ختمك! 🚗🫧`,
    arReady: (s, b, r) => `عربيتك هتلمع! إنت جنب ${s}${b} ومكافأتك (${r}) جاهزة — تعالى استلمها! 🚗🎉`,
    enEarn: (s, b) => `Car needs a shine? You're near ${s}${b} — stop by and scan your card! 🚗✨`,
    enReady: (s, b, r) => `You're near ${s}${b} — your reward (${r}) is ready! 🚗🎉`,
  },
  bakery: {
    emoji: "🥐",
    arEarn: (s, b) => `الريحة الحلوة قريبة منك! 😋 عدّي على ${s}${b} وخد حاجة حلوة وجمّع ختمك! 🥐🍰`,
    arReady: (s, b, r) => `الحلو مستنيك في ${s}${b}! مكافأتك (${r}) جاهزة — تعالى استلمها! 🍰🎉`,
    enEarn: (s, b) => `Fresh treats nearby! Pop into ${s}${b} and scan your card! 🥐`,
    enReady: (s, b, r) => `You're near ${s}${b} — your reward (${r}) is ready! 🍰🎉`,
  },
  gym: {
    emoji: "💪",
    arEarn: (s, b) => `بلاش كسل يا بطل! 💪 إنت قريب من ${s}${b} — خش اتمرّن وجمّع ختمك! 🏋️🔥`,
    arReady: (s, b, r) => `عاش يا بطل! إنت جنب ${s}${b} ومكافأتك (${r}) جاهزة — تعالى استلمها! 💪🎉`,
    enEarn: (s, b) => `No excuses! You're near ${s}${b} — crush your workout & scan your card! 💪`,
    enReady: (s, b, r) => `You're near ${s}${b} — your reward (${r}) is ready! 💪🎉`,
  },
  general: {
    emoji: "🎁",
    arEarn: (s, b) => `يا باشا إنت عدّيت جنب ${s}${b} — نورنا وجمّع ختمك على الكارت! 🎁✨`,
    arReady: (s, b, r) => `يا معلم إنت جنب ${s}${b} ومكافأتك (${r}) مستنياك — تعالى استلم! 🎉🎁`,
    enEarn: (s, b) => `You're near ${s}${b} — drop in and scan your card! 🎁`,
    enReady: (s, b, r) => `You're near ${s}${b} — your reward (${r}) is ready! 🎉`,
  },
};

const COMEBACK_COPY: Record<
  BusinessCategory,
  {
    ar: (name: string, shop: string, days: number) => string;
    en: (name: string, shop: string, days: number) => string;
  }
> = {
  cafe: {
    ar: (n, s, d) => `قهوتك وحشتها إيدك يا ${n} ☕ بقالك ${d} يوم مختفي عن ${s} — عدّي علينا النهارده!`,
    en: (n, s, d) => `Hey ${n}, it's been ${d} days since your last coffee at ${s} — we miss you! ☕`,
  },
  restaurant: {
    ar: (n, s, d) => `وحشتنا يا ${n}! 😋 بقالك ${d} يوم ماجيتش ${s} — الأكلة الحلوة مستنياك!`,
    en: (n, s, d) => `Hey ${n}, it's been ${d} days since your last visit at ${s} — come grab a bite! 🍔`,
  },
  barber: {
    ar: (n, s, d) => `إيه يا ${n}، مش وقت التظبيطة؟ 💈 بقالك ${d} يوم ماجيتش ${s} — مستنيينك!`,
    en: (n, s, d) => `Hey ${n}, it's been ${d} days since your last cut at ${s} — time for a refresh! 💈`,
  },
  salon: {
    ar: (n, s, d) => `وحشتينا يا ${n} ✨ بقالك ${d} يوم منورتيش ${s} — مستنيينك تدلّعي نفسك!`,
    en: (n, s, d) => `Hi ${n}, we miss you at ${s}! It's been ${d} days — come treat yourself ✨`,
  },
  car_wash: {
    ar: (n, s, d) => `عربيتك وحشتها التلميعة يا ${n} 🚗 بقالك ${d} يوم ماجيتش ${s} — عدّي علينا!`,
    en: (n, s, d) => `Hey ${n}, your car misses a shine! It's been ${d} days since your last wash at ${s} 🚗`,
  },
  bakery: {
    ar: (n, s, d) => `الحلو مستنيك يا ${n} 🍰 بقالك ${d} يوم ماجيتش ${s} — عدّي وحلّي يومك!`,
    en: (n, s, d) => `Hey ${n}, sweet treats are waiting at ${s}! It's been ${d} days — drop by 🥐`,
  },
  gym: {
    ar: (n, s, d) => `يلا يا وحش بلاش كسل 💪 بقالك ${d} يوم مجيتش ${s} — ارجع التمرين!`,
    en: (n, s, d) => `Hey ${n}, we miss you on the gym floor at ${s}! It's been ${d} days — let's go 💪`,
  },
  general: {
    ar: (n, s, d) => `وحشتنا يا ${n}! بقالك ${d} يوم مختفي عن ${s} 👀 عدّي علينا وكارتك مستنيك! 🎁`,
    en: (n, s, d) => `Hey ${n}, it's been ${d} days since your last visit at ${s} — we miss you! 🎁`,
  },
};

function resolveCategory(cat?: BusinessCategory): BusinessCategory {
  return cat && cat in NEARBY_COPY ? cat : "general";
}

/**
 * Playful Egyptian Arabic (+ emoji) automatic Wallet notification helpers,
 * tailored to the shop's business category, with clean English counterparts
 * when a shop switches notificationLang to "en".
 */
export function nearbyDefaultMessage(opts: {
  shopName: string;
  rewardLabel: string;
  ready: boolean;
  branchName?: string;
  lang?: "ar" | "en";
  category?: BusinessCategory;
}): string {
  const lang = opts.lang === "en" ? "en" : "ar";
  const branchPart = opts.branchName ? ` (${opts.branchName})` : "";
  const copy = NEARBY_COPY[resolveCategory(opts.category)];
  if (lang === "en") {
    return opts.ready
      ? copy.enReady(opts.shopName, branchPart, opts.rewardLabel)
      : copy.enEarn(opts.shopName, branchPart);
  }
  return opts.ready
    ? copy.arReady(opts.shopName, branchPart, opts.rewardLabel)
    : copy.arEarn(opts.shopName, branchPart);
}

export function welcomeWalletMessage(opts: {
  shopName: string;
  lang?: "ar" | "en";
}): string {
  const lang = opts.lang === "en" ? "en" : "ar";
  if (lang === "en") {
    return `Welcome to ${opts.shopName}! Show this pass on every visit ✨`;
  }
  return `أهلاً بيك في ${opts.shopName}! ورّينا الكارت في كل زيارة وجمّع هداياك 🎉✨`;
}

export function rewardReadyWalletMessage(opts: {
  shopName: string;
  rewardLabel: string;
  lang?: "ar" | "en";
}): string {
  const lang = opts.lang === "en" ? "en" : "ar";
  if (lang === "en") {
    return `Congrats! 🎉 Your reward is ready at ${opts.shopName}: ${opts.rewardLabel}`;
  }
  return `مبروك يا وحش! 🎉 مكافأتك جاهزة في ${opts.shopName}: ${opts.rewardLabel} — تعالى استلمها قبل ما تبرد 🔥`;
}

export function comebackDefaultMessage(opts: {
  name?: string | null;
  shopName: string;
  days: number;
  lang?: "ar" | "en";
  category?: BusinessCategory;
}): string {
  const lang = opts.lang === "en" ? "en" : "ar";
  const name = (opts.name || "").trim() || (lang === "en" ? "there" : "جميل");
  const copy = COMEBACK_COPY[resolveCategory(opts.category)];
  return lang === "en"
    ? copy.en(name, opts.shopName, opts.days)
    : copy.ar(name, opts.shopName, opts.days);
}

export function birthdayDefaultMessage(opts: {
  name?: string | null;
  shopName: string;
  bonusText?: string;
  lang?: "ar" | "en";
  category?: BusinessCategory;
}): string {
  const lang = opts.lang === "en" ? "en" : "ar";
  const name = (opts.name || "").trim();
  const accent = NEARBY_COPY[resolveCategory(opts.category)].emoji;
  if (lang === "en") {
    return `Happy Birthday ${name || "there"}! 🎂🎉 Celebrate with us at ${opts.shopName}${opts.bonusText ? ` — ${opts.bonusText}` : ""} ${accent}`;
  }
  return `كل سنة وإنت طيب يا ${name || "جميل"}! 🎂🎉 عيد ميلادك علينا في ${opts.shopName}${opts.bonusText ? ` — ${opts.bonusText}` : ""} تعالى احتفل معانا! ${accent}`;
}

export function vipUpgradeMessage(opts: {
  shopName: string;
  tierLabel: string;
  perk?: string;
  lang?: "ar" | "en";
}): string {
  const lang = opts.lang === "en" ? "en" : "ar";
  if (lang === "en") {
    return `Level up! 👑 You reached ${opts.tierLabel} at ${opts.shopName}!${opts.perk ? ` Perk: ${opts.perk} ✨` : ""}`;
  }
  return `يا جامد! 👑 اترقّيت رسمي لمستوى ${opts.tierLabel} في ${opts.shopName}!${opts.perk ? ` ميزتك: ${opts.perk} 🔥` : ""}`;
}
