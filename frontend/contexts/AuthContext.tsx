import React, { createContext, useState, useContext, ReactNode, useCallback } from 'react';
import { login as apiLogin, logout as apiLogout } from '../services/apiService.ts';

interface AuthContextType {
    isLoggedIn: boolean;
    login: (password: string) => Promise<void>;
    logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    // In a real app, you might check a cookie or token here
    const [isLoggedIn, setIsLoggedIn] = useState<boolean>(false);

    const login = useCallback(async (password: string) => {
        await apiLogin('doctor@example.com', password);
        setIsLoggedIn(true);
    }, []);

    const logout = useCallback(() => {
        apiLogout();
        setIsLoggedIn(false);
    }, []);

    return (
        <AuthContext.Provider value={{ isLoggedIn, login, logout }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = (): AuthContextType => {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};