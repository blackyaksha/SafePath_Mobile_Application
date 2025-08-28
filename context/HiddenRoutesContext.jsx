import React, { createContext, useState, useContext } from 'react';

const HiddenRoutesContext = createContext();

export function HiddenRoutesProvider({ children }) {
  const [hiddenRoutes, setHiddenRoutes] = useState(new Set());

  const hideRoute = (routeId) => {
    setHiddenRoutes(prev => {
      const newSet = new Set(prev);
      newSet.add(routeId);
      return newSet;
    });
  };

  const unhideRoute = (routeId) => {
    setHiddenRoutes(prev => {
      const newSet = new Set(prev);
      newSet.delete(routeId);
      return newSet;
    });
  };

  const isRouteHidden = (routeId) => {
    return hiddenRoutes.has(routeId);
  };

  return (
    <HiddenRoutesContext.Provider value={{ hideRoute, unhideRoute, isRouteHidden }}>
      {children}
    </HiddenRoutesContext.Provider>
  );
}

export function useHiddenRoutes() {
  const context = useContext(HiddenRoutesContext);
  if (!context) {
    throw new Error('useHiddenRoutes must be used within a HiddenRoutesProvider');
  }
  return context;
}