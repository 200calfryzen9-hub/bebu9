import React from 'react';
import { FarmerProfile, Achievement } from '../types';
import { Trophy, Award, Star, Zap, Baby, TrendingUp, Clock, Lock } from 'lucide-react';
import { ACHIEVEMENTS } from '../utils/gamificationService';

interface GamificationProfileProps {
  profile: FarmerProfile;
}

const IconMap: Record<string, any> = {
    'Trophy': Trophy,
    'Award': Award,
    'Star': Star,
    'Zap': Zap,
    'Baby': Baby,
    'TrendingUp': TrendingUp,
    'Clock': Clock
};

export const GamificationProfile: React.FC<GamificationProfileProps> = ({ profile }) => {
  const progressPercent = Math.min(100, (profile.xp / profile.nextLevelXp) * 100);

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-4">
      <div className="flex items-center justify-between mb-2">
        <div>
            <div className="text-xs text-gray-500 font-bold uppercase tracking-wider">Level {profile.level}</div>
            <div className="text-lg font-bold text-wagyu-700">{profile.title}</div>
        </div>
        <div className="bg-yellow-100 p-2 rounded-full text-yellow-600">
            <Trophy size={20} />
        </div>
      </div>
      
      {/* XP Bar */}
      <div className="w-full bg-gray-100 rounded-full h-2.5 mb-1">
        <div 
            className="bg-wagyu-500 h-2.5 rounded-full transition-all duration-1000" 
            style={{ width: `${progressPercent}%` }}
        ></div>
      </div>
      <div className="text-right text-xs text-gray-400 mb-4">
          あと {profile.nextLevelXp - profile.xp} XP
      </div>

      {/* Badges Preview */}
      <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
          {ACHIEVEMENTS.map(ach => {
              const isUnlocked = profile.unlockedBadges.includes(ach.id);
              const IconComponent = IconMap[ach.icon] || Star;
              
              return (
                  <div 
                    key={ach.id} 
                    className={`flex-shrink-0 w-12 h-12 rounded-full flex items-center justify-center border-2 ${
                        isUnlocked 
                        ? 'bg-yellow-50 border-yellow-200 text-yellow-500 shadow-sm' 
                        : 'bg-gray-50 border-gray-100 text-gray-300'
                    }`}
                    title={ach.name + (isUnlocked ? '' : ' (未解除)')}
                  >
                      {isUnlocked ? <IconComponent size={20} /> : <Lock size={16} />}
                  </div>
              );
          })}
      </div>
    </div>
  );
};