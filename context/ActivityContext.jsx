import React, { createContext, useContext, useState } from 'react';

const ActivityContext = createContext();

export const ActivityProvider = ({ children }) => {
  // Initialize with empty array instead of loading from storage
  const [recentActivity, setRecentActivity] = useState([]);

  const logActivity = (title, details = null) => {
    const newActivity = {
      id: Date.now(),
      title,
      details,
      timestamp: Date.now()
    };
    setRecentActivity(prev => [newActivity, ...prev].slice(0, 10));
  };

  const clearAllActivities = () => {
    setRecentActivity([]);
  };

  return (
    <ActivityContext.Provider value={{ recentActivity, logActivity, clearAllActivities }}>
      {children}
    </ActivityContext.Provider>
  );
};

export const useActivityLog = () => {
  const context = useContext(ActivityContext);
  if (!context) {
    throw new Error('useActivityLog must be used within an ActivityProvider');
  }
  return context;
}; 