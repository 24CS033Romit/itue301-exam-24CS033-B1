import { createContext, useCallback, useState } from 'react';

// eslint-disable-next-line react-refresh/only-export-components
export const AuthContext = createContext(null);

const TOKEN_KEY = 'swiftparcel_token';
const CUSTOMER_KEY = 'swiftparcel_customer';
const ROLE_KEY = 'swiftparcel_role';

function isTokenExpired(token) {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return false;
    const payload = JSON.parse(atob(parts[1]));
    if (typeof payload.exp === 'number') {
      return payload.exp * 1000 <= Date.now();
    }
    return false;
  } catch {
    return true;
  }
}

function loadStoredAuth() {
  try {
    const storedToken = localStorage.getItem(TOKEN_KEY);
    const storedCustomer = localStorage.getItem(CUSTOMER_KEY);
    const storedRole = localStorage.getItem(ROLE_KEY);

    if (!storedToken || !storedCustomer || !storedRole || isTokenExpired(storedToken)) {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(CUSTOMER_KEY);
      localStorage.removeItem(ROLE_KEY);
      return { customer: null, token: null, role: null };
    }

    return {
      customer: JSON.parse(storedCustomer),
      token: storedToken,
      role: storedRole,
    };
  } catch {
    return { customer: null, token: null, role: null };
  }
}

export function AuthProvider({ children }) {
  const [authState, setAuthState] = useState(loadStoredAuth);

  const login = useCallback((customerData, authToken, userRole) => {
    localStorage.setItem(TOKEN_KEY, authToken);
    localStorage.setItem(CUSTOMER_KEY, JSON.stringify(customerData));
    localStorage.setItem(ROLE_KEY, userRole);

    setAuthState({
      customer: customerData,
      token: authToken,
      role: userRole,
    });
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(CUSTOMER_KEY);
    localStorage.removeItem(ROLE_KEY);

    setAuthState({
      customer: null,
      token: null,
      role: null,
    });
  }, []);

  return (
    <AuthContext.Provider
      value={{
        customer: authState.customer,
        token: authState.token,
        role: authState.role,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
