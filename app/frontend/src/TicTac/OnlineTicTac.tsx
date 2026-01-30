import { useState, useEffect } from "react";
import { useOutletContext } from "react-router-dom";
import { TicTacAPI, type User } from "./services/api";
import { useOnlineGame } from "./hooks/useOnlineGame";
import TicTacGame from "./TicTacGame";
import { UseTokenStore, UseUserStore } from "../userAuth/zustand/useStore";

interface OutletContextType {
  isSidebarOpen?: boolean;
}


const OnlineTicTac = () => {
  const { isSidebarOpen } = useOutletContext<OutletContextType>();
  
  const { user: authUser } = UseUserStore();
  const [user, setUser] = useState<User | null>(null);

  const {
    currentGame,
    isSearching,
    opponent,
    isConnected,
    findMatch,
    cancelSearch,
    makeMove,
    forfeit,
    resetGame
  } = useOnlineGame(user);

  useEffect(() => {
    if (!authUser?.id || user) return;
    handleLogin();
  }, [authUser?.id]);

  const handleLogin = async () => {
    if (!authUser?.id) return;

    try {
      const existsResp = await TicTacAPI.GetUserById(authUser.id.toString());

      if (existsResp.exists && existsResp.user) {
        setUser(existsResp.user);
      } else {
        console.warn(`User ID ${authUser.id} not found in tictac backend. Waiting for Kafka sync...`);
      }
    } catch (err) {
      console.error('Failed to get user:', err);
    }
  };

  // Don't render until user is loaded
  if (!user) {
    return (
      <div className={`h-[calc(100vh-120px)] flex items-center justify-center bg-[rgba(15,26,36,0.5)] md:rounded-tl-4xl`}>
        <div className="text-white text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-cyan-400 mx-auto mb-4"></div>
          <p>Loading player data...</p>
        </div>
      </div>
    );
  }


  return <TicTacGame 
    isSidebarOpen={isSidebarOpen}
    mode="online" 
    onlineProps={{
      currentGame,
      opponent,
      user,
      makeMove,
      forfeit,
      findMatch,
      resetGame,
      isSearching,
      cancelSearch,
      isConnected
    }}
  />;
};

export default OnlineTicTac;
