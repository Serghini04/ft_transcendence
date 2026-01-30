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
  
  const { token } = UseTokenStore();
  const { user: authUser } = UseUserStore();
  const [user, setUser] = useState<User | null>(null);

  const usernameToUse = authUser?.name ?? '';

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
    if (!authUser || user) return;

    if (!usernameToUse || usernameToUse.trim().length < 3) {
      return;
    }

    handleLogin();
  }, [authUser]);

  const handleLogin = async () => {
    

    try {
      const existsResp = await TicTacAPI.CheckUserExists(usernameToUse);

      let newUser: User | undefined;
      if (existsResp.exists && existsResp.user) {
        newUser = existsResp.user;
      } else {
        const created = await fetch(`/api/users/create`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ username: usernameToUse }),
          credentials: 'include'
        });

        if (!created.ok) {
          const text = await created.text();
          throw new Error(`Failed to create user: ${created.status} - ${text}`);
        }

        const body = await created.json();
        newUser = body.user as User;
      }

      if (!newUser) throw new Error('User not returned from API');

      // setUser(newUser);
    } catch (err) {
      console.error('Failed to login:', err);
    }
  };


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
