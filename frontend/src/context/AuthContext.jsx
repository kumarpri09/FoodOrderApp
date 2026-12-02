



import {
  createContext,
  useContext,
  useEffect,
  useState
} from "react";

import {
  loginUser,
  registerUser,
  getCurrentUser
} from "../services/authService";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("smartbite_user"));
    } catch {
      return null;
    }
  });

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function verifySession() {
      const token = localStorage.getItem("smartbite_token");

      if (!token) {
        setUser(null);
        setLoading(false);
        return;
      }

      try {
        const response = await getCurrentUser();
        setUser(response.user);
        localStorage.setItem(
          "smartbite_user",
          JSON.stringify(response.user)
        );
      } catch {
        localStorage.removeItem("smartbite_token");
        localStorage.removeItem("smartbite_user");
        setUser(null);
      } finally {
        setLoading(false);
      }
    }

    verifySession();
  }, []);

  async function register(data) {
    const response = await registerUser(data);
    saveSession(response);
    return response;
  }

  async function login(credentials) {
    const response = await loginUser(credentials);
    saveSession(response);
    return response;
  }

  function saveSession(response) {
    localStorage.setItem("smartbite_token", response.token);
    localStorage.setItem(
      "smartbite_user",
      JSON.stringify(response.user)
    );
    setUser(response.user);
  }

  function logout() {
    localStorage.removeItem("smartbite_token");
    localStorage.removeItem("smartbite_user");
    setUser(null);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        register,
        login,
        logout,
        isAuthenticated: Boolean(user)
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
}
