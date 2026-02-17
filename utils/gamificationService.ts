import { Cow, Calf, BreedingEvent, CowRank, Achievement, EventType } from '../types';

// XP Values for actions
// Typed as Record<string, number> to allow flexible indexing and prevent TS7053 errors
export const XP_TABLE: Record<string, number> = {
  [EventType.INSEMINATION]: 50,
  [EventType.CALVING]: 150,
  [EventType.PREG_CHECK]: 30,
  [EventType.ESTRUS]: 20,
  [EventType.WEANING]: 20, // Added missing key
  [EventType.CIDR_INSERTION]: 30,
  [EventType.CIDR_REMOVAL]: 30,
  [EventType.PG_INJECTION]: 30,
  [EventType.TREATMENT]: 20,
  [EventType.NOTE]: 10,
  LOGIN: 10,
};

// Level Calculations
export const calculateLevelInfo = (totalXp: number) => {
  // Simple formula: Level N requires N * 100 XP base + cumulative
  // Level 1: 0-200
  // Level 2: 201-500
  // Level 3: 501-900 ...
  
  let level = 1;
  let requiredXp = 200;
  
  while (totalXp >= requiredXp) {
    totalXp -= requiredXp;
    level++;
    requiredXp = Math.floor(requiredXp * 1.2); // Curve gets steeper
  }
  
  return {
    level,
    currentXp: totalXp,
    nextLevelXp: requiredXp
  };
};

export const getFarmerTitle = (level: number): string => {
  if (level < 5) return '見習い牛飼い';
  if (level < 10) return '中堅農家';
  if (level < 20) return '熟練繁殖農家';
  if (level < 30) return '和牛の匠';
  return 'レジェンド生産者';
};

// Self-Rewards for Motivation (Paid by user themselves)
export const LEVEL_REWARDS: Record<number, string> = {
  2: "自販機の高いコーヒー",
  3: "コンビニの高級スイーツ",
  5: "ラーメン（全部のせ）",
  7: "新しい作業用手袋",
  10: "焼肉ランチ",
  12: "ちょっと良いビール",
  15: "新しい長靴 or 作業着",
  20: "居酒屋で祝杯",
  25: "回転寿司（皿の色気にせず）",
  30: "高級和牛ステーキ",
  40: "温泉旅行（日帰り）",
  50: "トラクターの芳香剤（高級）",
};

export const getLevelReward = (level: number): string => {
    // Exact match
    if (LEVEL_REWARDS[level]) return LEVEL_REWARDS[level];
    
    // Generic rewards for intermediate levels
    const generics = [
        "好きなお菓子を買う", 
        "いつもより早く寝る", 
        "昼寝を30分する", 
        "アイスクリームを食べる",
        "晩酌のおつまみ一品追加",
        "マッサージに行く"
    ];
    // Use level as seed for consistency
    return generics[level % generics.length];
};

// Cow Ranking Logic
export const calculateCowRank = (cow: Cow, calves: Calf[]): CowRank => {
  const cowCalves = calves.filter(c => c.motherId === cow.id);
  
  if (cowCalves.length === 0) return '-';

  // 1. Average Price Logic
  const validPrices = cowCalves.filter(c => c.price !== undefined).map(c => c.price as number);
  if (validPrices.length === 0) return 'B'; // Default if no price data

  const avgPrice = validPrices.reduce((a, b) => a + b, 0) / validPrices.length;

  // Thresholds (Example)
  if (avgPrice >= 800000) return 'S';
  if (avgPrice >= 650000) return 'A';
  if (avgPrice >= 500000) return 'B';
  return 'C';
};

// Achievements Definitions
export const ACHIEVEMENTS: Achievement[] = [
  {
    id: 'FIRST_CALVING',
    name: '生命の誕生',
    description: '初めての分娩を記録する',
    icon: 'Baby',
    condition: (cows, calves, events) => events.some(e => e.type === EventType.CALVING),
  },
  {
    id: 'HIGH_PRICE_BREEDER',
    name: '高値販売',
    description: '子牛を80万円以上で販売する',
    icon: 'TrendingUp',
    condition: (cows, calves, events) => calves.some(c => (c.price || 0) >= 800000),
  },
  {
    id: 'CONSISTENT_BREEDER',
    name: '安定経営',
    description: '分娩間隔400日以内を達成する',
    icon: 'Clock',
    condition: (cows, calves, events) => {
        // Mock logic: check if any cow has good interval (simplified)
        return cows.some(c => c.events.filter(e => e.type === EventType.CALVING).length >= 2);
    }
  },
  {
    id: 'TECH_ADOPTER',
    name: 'ハイテク農家',
    description: 'トンボ(CIDR)またはPGを使用する',
    icon: 'Zap',
    condition: (cows, calves, events) => events.some(e => e.type === EventType.CIDR_INSERTION || e.type === EventType.PG_INJECTION),
  }
];

export const checkNewBadges = (currentBadges: string[], cows: Cow[], calves: Calf[], events: BreedingEvent[]): Achievement[] => {
    const newUnlocks: Achievement[] = [];
    
    ACHIEVEMENTS.forEach(ach => {
        if (!currentBadges.includes(ach.id)) {
            if (ach.condition(cows, calves, events)) {
                newUnlocks.push(ach);
            }
        }
    });
    
    return newUnlocks;
};