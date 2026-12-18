import {createContext, useContext, useMemo, useState} from 'react';

// Lets the login page tell the router "hold on, the player is in the middle of
// the waiting game", so a successful login does not yank them to the dashboard.
const WakeContext = createContext({holding: false, setHolding: () => {}});

export function WakeProvider({children}) {
    const [holding, setHolding] = useState(false);
    const value = useMemo(() => ({holding, setHolding}), [holding]);

    return <WakeContext.Provider value={value}>{children}</WakeContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useWake() {
    return useContext(WakeContext);
}
