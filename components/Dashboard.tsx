import React from 'react';
import { Cow, DashboardAlert, GeneralEvent, FarmerProfile } from '../types';
import { Bell, AlertTriangle, Calendar, CheckCircle } from 'lucide-react';
import { CalendarView } from './CalendarView';
import { getCalendarEvents, formatDateJP } from '../utils/breedingService';
import { GamificationProfile } from './GamificationProfile';

interface DashboardProps {
  cows: Cow[];
  alerts: DashboardAlert[];
  onCowClick: (cowId: string) => void;
  generalEvents: GeneralEvent[];
  onAddGeneralEvent: (event: Omit<GeneralEvent, 'id'>) => void;
  farmerProfile: FarmerProfile;
}

export const Dashboard: React.FC<DashboardProps> = ({ cows, alerts, onCowClick, generalEvents, onAddGeneralEvent, farmerProfile }) => {
  const urgentAlerts = alerts.filter(a => a.type === 'URGENT');
  const warningAlerts = alerts.filter(a => a.type === 'WARNING');
  const infoAlerts = alerts.filter(a => a.type === 'INFO');
  
  // Merge cow events and general events
  const cowEvents = getCalendarEvents(cows);
  const calendarEvents = [
      ...cowEvents,
      ...generalEvents.map(g => ({
          date: g.date,
          type: 'GENERAL' as const,
          title: g.title,
          color: g.color,
          cowId: undefined
      }))
  ];

  return (
    <div className="p-4 space-y-6 pb-24">
      <header className="flex justify-between items-center mb-2">
        <div>
            <h1 className="text-2xl font-bold text-gray-900">和牛メイト</h1>
            <p className="text-sm text-gray-500">{formatDateJP(new Date())} の作業</p>
        </div>
        <div className="bg-wagyu-100 p-2 rounded-full relative">
            <Bell className="text-wagyu-700" size={24} />
            {alerts.length > 0 && (
                <span className="absolute top-0 right-0 block h-3 w-3 rounded-full ring-2 ring-white bg-red-500" />
            )}
        </div>
      </header>

      {/* Gamification Profile */}
      <section>
          <GamificationProfile profile={farmerProfile} />
      </section>

      {/* Calendar Section */}
      <section>
          <CalendarView 
            events={calendarEvents} 
            onCowClick={onCowClick} 
            onAddGeneralEvent={onAddGeneralEvent}
          />
      </section>

      {/* Urgent Section */}
      {urgentAlerts.length > 0 && (
        <section>
          <h2 className="text-lg font-bold text-red-600 mb-2 flex items-center">
            <AlertTriangle className="mr-2" size={20} />
            至急対応 ({urgentAlerts.length})
          </h2>
          <div className="space-y-3">
            {urgentAlerts.map(alert => (
              <div 
                key={alert.id} 
                onClick={() => onCowClick(alert.cowId)}
                className="bg-red-50 border-l-4 border-red-500 p-4 rounded-r-lg shadow-sm active:scale-95 transition-transform"
              >
                <div className="flex justify-between items-start">
                    <div>
                        <h3 className="font-bold text-red-900">{alert.cowName}</h3>
                        <p className="text-sm text-red-700">{alert.message}</p>
                    </div>
                    <span className="text-xs font-mono bg-white px-2 py-1 rounded border border-red-100 text-red-500">
                        {formatDateJP(alert.date, 'short')}
                    </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Warning/Suggestion Section */}
      {warningAlerts.length > 0 && (
        <section>
          <h2 className="text-lg font-bold text-amber-600 mb-2 flex items-center">
            <Calendar className="mr-2" size={20} />
            種付け誘導・注意 ({warningAlerts.length})
          </h2>
          <div className="space-y-3">
            {warningAlerts.map(alert => (
              <div 
                key={alert.id}
                onClick={() => onCowClick(alert.cowId)}
                className="bg-amber-50 border-l-4 border-amber-500 p-4 rounded-r-lg shadow-sm active:scale-95 transition-transform"
              >
                 <div className="flex justify-between items-start">
                    <div>
                        <h3 className="font-bold text-amber-900">{alert.cowName}</h3>
                        <p className="text-sm text-amber-700">{alert.message}</p>
                    </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Info/Calendar Section (List view of daily tasks) */}
      <section>
         <h2 className="text-lg font-bold text-wagyu-700 mb-2 flex items-center">
            <CheckCircle className="mr-2" size={20} />
            本日の予定 ({infoAlerts.length})
          </h2>
          {infoAlerts.length === 0 ? (
              <div className="p-6 text-center text-gray-400 bg-white rounded-lg border border-dashed border-gray-300">
                  本日の予定はありません
              </div>
          ) : (
             <div className="space-y-2">
                {infoAlerts.map(alert => (
                <div 
                    key={alert.id}
                    onClick={() => onCowClick(alert.cowId)}
                    className="bg-white border border-gray-100 p-3 rounded-lg shadow-sm flex items-center justify-between active:bg-gray-50"
                >
                    <div className="flex items-center">
                        <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold mr-3">
                            {alert.cowName.substring(0,1)}
                        </div>
                        <div>
                            <div className="font-bold text-gray-800">{alert.cowName}</div>
                            <div className="text-xs text-gray-500">{alert.message}</div>
                        </div>
                    </div>
                </div>
                ))}
             </div>
          )}
      </section>

      {/* Quick Stats Grid */}
      <section className="grid grid-cols-2 gap-3 mt-4">
          <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 text-center">
              <div className="text-2xl font-bold text-gray-800">{cows.length}</div>
              <div className="text-xs text-gray-500 uppercase tracking-wider">総頭数</div>
          </div>
          <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 text-center">
              <div className="text-2xl font-bold text-wagyu-600">
                {cows.filter(c => c.status === 'PREGNANT').length}
              </div>
              <div className="text-xs text-gray-500 uppercase tracking-wider">妊娠中</div>
          </div>
      </section>
    </div>
  );
};