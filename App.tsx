
import React, { useState, useEffect, useRef } from 'react';
import { Navigation } from './components/Navigation';
import { Dashboard } from './components/Dashboard';
import { CowList } from './components/CowList';
import { CowDetail } from './components/CowDetail';
import { Analytics } from './components/Analytics';
import { Settings } from './components/Settings';
import { MOCK_COWS, MOCK_CALVES } from './data/mockData';
import { DEFAULT_SETTINGS, MOCK_BULLS as INITIAL_BULLS } from './constants';
import { generateAlerts, calculateExpectedCalvingDate, recalculateCowStatus } from './utils/breedingService';
import { Cow, BreedingEvent, EventType, BreedingStatus, GeneralEvent, FarmerProfile, Calf } from './types';
import { XP_TABLE, calculateLevelInfo, getFarmerTitle, checkNewBadges, getLevelReward } from './utils/gamificationService';
import { Trophy, Gift, Wifi, WifiOff } from 'lucide-react';
import { initFirebase, saveToRemote, subscribeToRemote } from './utils/firebaseService';

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [settings, setSettings] = useState(() => {
    const saved = localStorage.getItem('wagyu_settings');
    return saved ? JSON.parse(saved) : DEFAULT_SETTINGS;
  });
  const [cows, setCows] = useState<Cow[]>(() => {
    const saved = localStorage.getItem('wagyu_cows');
    return saved ? JSON.parse(saved) : MOCK_COWS;
  });
  const [calves, setCalves] = useState<Calf[]>(() => {
    const saved = localStorage.getItem('wagyu_calves');
    return saved ? JSON.parse(saved) : MOCK_CALVES;
  });
  const [selectedCowId, setSelectedCowId] = useState<string | null>(null);
  const [bullList, setBullList] = useState<string[]>(INITIAL_BULLS);
  const [generalEvents, setGeneralEvents] = useState<GeneralEvent[]>(() => {
      const saved = localStorage.getItem('wagyu_general_events');
      return saved ? JSON.parse(saved) : [];
  });
  const [farmerProfile, setFarmerProfile] = useState<FarmerProfile>(() => {
      const saved = localStorage.getItem('wagyu_profile');
      return saved ? JSON.parse(saved) : { level: 1, xp: 0, nextLevelXp: 200, title: '見習い牛飼い', unlockedBadges: [] };
  });

  const [showLevelUp, setShowLevelUp] = useState<{show: boolean, oldLevel: number, newLevel: number}>({show: false, oldLevel: 1, newLevel: 1});
  const [showXpGain, setShowXpGain] = useState<{show: boolean, amount: number}>({show: false, amount: 0});
  const [showConfetti, setShowConfetti] = useState(false);
  const isRemoteUpdate = useRef(false);
  const [syncStatus, setSyncStatus] = useState<'OFFLINE' | 'ONLINE'>('OFFLINE');

  // Firebase Init & Sync Effects
  useEffect(() => {
      if (settings.sync?.enabled && settings.sync?.firebaseConfigString) {
          const success = initFirebase(settings.sync.firebaseConfigString);
          if (success) {
              setSyncStatus('ONLINE');
              
              // Helper: Normalize Firebase data (handles Objects, Arrays, Nulls)
              const normalizeData = <T,>(data: any): T[] => {
                  if (!data) return [];
                  // If it's an object (Firebase often returns objects with ID keys), convert to array values
                  // If it's already an array, use it
                  const list = Array.isArray(data) ? data : Object.values(data);
                  // Filter out null/undefined values (Firebase deletions leave nulls in sparse arrays)
                  return list.filter((item: any) => item != null);
              };

              subscribeToRemote(settings.sync.familyId, 'cows', (val) => { 
                  isRemoteUpdate.current = true; 
                  const rawCows = normalizeData<Cow>(val);
                  
                  // CRITICAL: Deep sanitize internal arrays (events, badges)
                  // This prevents "Cannot read properties of undefined (reading 'type')" crashes
                  const safeCows = rawCows.map(c => ({
                      ...c,
                      events: c.events ? normalizeData<BreedingEvent>(c.events) : [],
                      badges: c.badges ? normalizeData<string>(c.badges) : []
                  }));
                  
                  setCows(safeCows); 
              });
              
              subscribeToRemote(settings.sync.familyId, 'calves', (val) => { 
                  isRemoteUpdate.current = true; 
                  setCalves(normalizeData<Calf>(val)); 
              });
              subscribeToRemote(settings.sync.familyId, 'events', (val) => { 
                  isRemoteUpdate.current = true; 
                  setGeneralEvents(normalizeData<GeneralEvent>(val)); 
              });
          }
      }
  }, [settings.sync?.enabled]);

  useEffect(() => { localStorage.setItem('wagyu_cows', JSON.stringify(cows)); if (settings.sync?.enabled && !isRemoteUpdate.current && syncStatus === 'ONLINE') saveToRemote(settings.sync.familyId, 'cows', cows); isRemoteUpdate.current = false; }, [cows]);
  useEffect(() => { localStorage.setItem('wagyu_calves', JSON.stringify(calves)); if (settings.sync?.enabled && !isRemoteUpdate.current && syncStatus === 'ONLINE') saveToRemote(settings.sync.familyId, 'calves', calves); isRemoteUpdate.current = false; }, [calves]);
  useEffect(() => { localStorage.setItem('wagyu_general_events', JSON.stringify(generalEvents)); if (settings.sync?.enabled && !isRemoteUpdate.current && syncStatus === 'ONLINE') saveToRemote(settings.sync.familyId, 'events', generalEvents); isRemoteUpdate.current = false; }, [generalEvents]);
  useEffect(() => { localStorage.setItem('wagyu_profile', JSON.stringify(farmerProfile)); }, [farmerProfile]);
  useEffect(() => { localStorage.setItem('wagyu_settings', JSON.stringify(settings)); }, [settings]);

  // Handle Browser Back Button (PopState)
  useEffect(() => {
    const handlePopState = (event: PopStateEvent) => {
        // If we have a state, or if simply the URL changed (hash handling is minimal here)
        // We assume any popstate means "go back".
        if (selectedCowId) {
            setSelectedCowId(null);
        }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [selectedCowId]);

  // Safety check: If selected cow doesn't exist anymore, clear selection
  useEffect(() => {
    if (selectedCowId && !cows.find(c => c.id === selectedCowId)) {
        setSelectedCowId(null);
    }
  }, [selectedCowId, cows]);

  const alerts = generateAlerts(cows, settings);

  const handleCowClick = (cowId: string) => {
      // Push state so back button works
      window.history.pushState({ cowId }, '', `#cow-${cowId}`);
      setSelectedCowId(cowId);
  };
  
  const handleBack = () => {
      // Programmatic back triggers popstate or just mimics it
      if (window.history.state?.cowId) {
          window.history.back();
      } else {
          setSelectedCowId(null);
      }
  };
  
  const handleDeleteCow = (cowId: string) => {
      // 1. Close detail view first
      setSelectedCowId(null);
      // 2. Switch to list view to show result
      setActiveTab('list');
      // 3. Delete data
      setCows(prev => prev.filter(c => c.id !== cowId));
      setCalves(prev => prev.filter(c => c.motherId !== cowId));
  };
  
  // NEW: Add Cow Manually
  const handleAddCow = (newCow: Cow) => {
      setCows(prev => [...prev, newCow]);
      setShowConfetti(true); setTimeout(() => setShowConfetti(false), 2000);
  };

  const handleUpdateCow = (updatedCow: Cow) => setCows(prev => prev.map(c => c.id === updatedCow.id ? updatedCow : c));
  const handleAddCalf = (newCalf: Calf) => { setCalves(prev => [...prev, newCalf]); handleGainXp(XP_TABLE[EventType.CALVING] || 50); };
  const handleUpdateCalf = (updatedCalf: Calf) => setCalves(prev => prev.map(c => c.id === updatedCalf.id ? updatedCalf : c));
  const handleDeleteCalf = (calfId: string) => setCalves(prev => prev.filter(c => c.id !== calfId));
  const handleResetSalesData = () => setCalves(prev => prev.map(c => ({ ...c, price: undefined, weight: undefined, grade: undefined, auctionDate: undefined })));
  const handleAddGeneralEvent = (event: Omit<GeneralEvent, 'id'>) => { setGeneralEvents(prev => [...prev, { ...event, id: Date.now().toString() }]); handleGainXp(XP_TABLE.NOTE || 10); };
  
  // Wrapper for Import to switch tab
  const handleImportCows = (newCows: Cow[]) => {
      setCows(newCows);
      if (newCows.length > 0) {
          setActiveTab('list');
      }
  };

  const handleGainXp = (amount: number) => {
      setShowXpGain({show: true, amount}); setTimeout(() => setShowXpGain({show: false, amount: 0}), 2000);
      setFarmerProfile(prev => {
          const newTotalXp = prev.xp + amount;
          const { level, nextLevelXp } = calculateLevelInfo(newTotalXp);
          if (level > prev.level) { setTimeout(() => { setShowLevelUp({show: true, oldLevel: prev.level, newLevel: level}); setShowConfetti(true); setTimeout(() => setShowConfetti(false), 4000); }, 500); }
          return { ...prev, xp: newTotalXp, level, nextLevelXp, title: getFarmerTitle(level) };
      });
  };

  useEffect(() => {
     try {
         // Safely extract events, ensuring we don't crash on undefined properties
         const allEvents = cows.flatMap(c => c.events || []);
         const newBadges = checkNewBadges(farmerProfile.unlockedBadges, cows, calves, allEvents);
         if (newBadges.length > 0) {
             setFarmerProfile(prev => ({ ...prev, unlockedBadges: [...prev.unlockedBadges, ...newBadges.map(b => b.id)] }));
             setShowConfetti(true); setTimeout(() => setShowConfetti(false), 3000);
         }
     } catch (e) {
         console.warn("Badge check failed:", e);
     }
  }, [cows, calves]);

  const handleAddEvent = (cowId: string, event: Partial<BreedingEvent>) => {
    const xpAmount = XP_TABLE[event.type as EventType] || 10;
    handleGainXp(xpAmount);

    setCows(prev => prev.map(cow => {
        if (cow.id !== cowId) return cow;

        const newEvents = [...(cow.events || []), { ...event, id: Date.now().toString() } as BreedingEvent];
        let newStatus = cow.status;
        let newLastInsem = cow.lastInseminationDate;
        let newLastCalving = cow.lastCalvingDate;
        let newExpCalving = cow.expectedCalvingDate;

        if (event.type === EventType.INSEMINATION && event.date) {
            newStatus = BreedingStatus.INSEMINATED;
            newLastInsem = event.date;
            newExpCalving = calculateExpectedCalvingDate(event.date); // Tentative
            setShowConfetti(true); setTimeout(() => setShowConfetti(false), 2000);
        } else if (event.type === EventType.CALVING && event.date) {
            newStatus = BreedingStatus.RECOVERY; 
            newLastCalving = event.date;
            newExpCalving = undefined; 
            setShowConfetti(true); setTimeout(() => setShowConfetti(false), 2000);
        } else if (event.type === EventType.PREG_CHECK) {
            // Pregnancy Check Logic
            if (event.metadata?.pregResult === true) {
                newStatus = BreedingStatus.PREGNANT;
                // keep expectedCalvingDate as calculated from insemination
                setShowConfetti(true); setTimeout(() => setShowConfetti(false), 2000);
            } else {
                newStatus = BreedingStatus.EMPTY;
                newExpCalving = undefined; // Clear expectation
            }
        }

        return {
            ...cow,
            events: newEvents,
            status: newStatus,
            lastInseminationDate: newLastInsem,
            lastCalvingDate: newLastCalving,
            expectedCalvingDate: newExpCalving
        };
    }));
  };

  // NEW: Delete event and recalculate status + Sync Calf Deletion
  const handleDeleteEvent = (cowId: string, eventId: string) => {
      // First, get the event to be deleted to check its type
      const cow = cows.find(c => c.id === cowId);
      const eventToDelete = cow?.events.find(e => e.id === eventId);

      if (eventToDelete && eventToDelete.type === EventType.CALVING) {
          // If deleting a calving event, ask to delete associated calf
          const calvingDate = eventToDelete.date;
          // Find calf born on this date from this mother
          const linkedCalf = calves.find(c => c.motherId === cowId && c.birthDate === calvingDate);
          
          if (linkedCalf) {
              if (window.confirm('【確認】この日の分娩記録に関連する「子牛データ」も同時に削除しますか？\n（通常は「OK」を押して整合性を保ちます）')) {
                  setCalves(prev => prev.filter(c => c.id !== linkedCalf.id));
              }
          }
      }

      // Proceed with event deletion
      setCows(prev => prev.map(cow => {
          if (cow.id !== cowId) return cow;
          
          const filteredEvents = cow.events.filter(e => e.id !== eventId);
          // Recalculate status based on remaining events
          const { status, lastInseminationDate, lastCalvingDate, expectedCalvingDate } = recalculateCowStatus(filteredEvents);

          return {
              ...cow,
              events: filteredEvents,
              status,
              lastInseminationDate,
              lastCalvingDate,
              expectedCalvingDate
          };
      }));
  };

  let content;
  // Ensure we have a valid cow object if an ID is selected
  const targetCow = selectedCowId ? cows.find(c => c.id === selectedCowId) : null;

  if (targetCow) {
      content = ( 
        <CowDetail 
            cow={targetCow} 
            allCows={cows} 
            calves={calves.filter(c => c.motherId === targetCow.id)} 
            onBack={handleBack} 
            onAddEvent={handleAddEvent}
            onDeleteEvent={handleDeleteEvent} 
            bullList={bullList} 
            onUpdateBullList={setBullList} 
            onDelete={handleDeleteCow} 
            onUpdate={handleUpdateCow} 
            onAddCalf={handleAddCalf} 
            onUpdateCalf={handleUpdateCalf} 
            onDeleteCalf={handleDeleteCalf} 
        /> 
      );
  } else {
    // Default Views
    switch (activeTab) {
      case 'dashboard': content = ( <Dashboard cows={cows} alerts={alerts} onCowClick={handleCowClick} generalEvents={generalEvents} onAddGeneralEvent={handleAddGeneralEvent} farmerProfile={farmerProfile} /> ); break;
      case 'list': content = <CowList cows={cows} onCowClick={handleCowClick} settings={settings} onAddCow={handleAddCow} />; break;
      case 'analytics': content = ( <Analytics cows={cows} calves={calves} onResetData={handleResetSalesData} /> ); break;
      case 'settings': content = ( <Settings settings={settings} onSave={setSettings} cows={cows} onImportCows={handleImportCows} /> ); break;
      default: content = ( <Dashboard cows={cows} alerts={alerts} onCowClick={handleCowClick} generalEvents={generalEvents} onAddGeneralEvent={handleAddGeneralEvent} farmerProfile={farmerProfile} /> );
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 text-gray-800 font-sans max-w-md mx-auto relative shadow-2xl overflow-hidden">
        {settings.sync?.enabled && ( <div className={`absolute top-0 right-0 p-2 z-50 ${syncStatus === 'ONLINE' ? 'text-green-500' : 'text-gray-400'}`}> {syncStatus === 'ONLINE' ? <Wifi size={16} /> : <WifiOff size={16} />} </div> )}
        {showConfetti && ( <div className="absolute inset-0 z-50 pointer-events-none flex items-start justify-center overflow-hidden"> <div className="w-full h-full animate-pop flex items-center justify-center"> <span className="text-6xl">🎉</span> </div> </div> )}
        {showXpGain.show && ( <div className="absolute top-20 right-4 z-50 animate-bounce"> <div className="bg-yellow-400 text-white font-bold px-4 py-2 rounded-full shadow-lg"> +{showXpGain.amount} XP </div> </div> )}
        {showLevelUp.show && (
            <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4 animate-fade-in">
                <div className="bg-white rounded-2xl p-8 text-center max-w-sm w-full shadow-2xl transform scale-100">
                     <div className="text-yellow-500 mb-4 flex justify-center"><Trophy size={64} /></div>
                     <h2 className="text-2xl font-black text-gray-900 mb-2">LEVEL UP!</h2>
                     <div className="flex items-center justify-center gap-4 text-xl font-bold mb-4"><span className="text-gray-400">{showLevelUp.oldLevel}</span><span className="text-gray-300">→</span><span className="text-wagyu-600 text-3xl">{showLevelUp.newLevel}</span></div>
                     <div className="mb-6"><p className="text-gray-600 mb-2">新しい称号を獲得しました:</p><div className="font-bold text-lg text-wagyu-700 mb-4">{getFarmerTitle(showLevelUp.newLevel)}</div><div className="bg-yellow-50 p-4 rounded-xl border border-yellow-200"><div className="text-xs font-bold text-yellow-800 uppercase mb-1">自分へのご褒美（自腹）</div><div className="text-lg font-bold text-gray-800 flex items-center justify-center gap-2"><Gift size={20} className="text-pink-500" />{getLevelReward(showLevelUp.newLevel)}</div></div></div>
                     <button onClick={() => setShowLevelUp({ ...showLevelUp, show: false})} className="w-full bg-wagyu-600 text-white font-bold py-3 rounded-xl shadow-lg active:scale-95 transition-transform">最高！</button>
                </div>
            </div>
        )}
        <main className="h-screen overflow-hidden flex flex-col">
            <div className="flex-1 overflow-y-auto relative scroll-smooth">{content}</div>
        </main>
        {/* Hide navigation if in detail view (targetCow exists) */}
        {!targetCow && ( <Navigation currentTab={activeTab} onTabChange={setActiveTab} /> )}
    </div>
  );
}
