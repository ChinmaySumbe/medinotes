import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext.tsx';
import { PowerIcon, MegaphoneIcon } from './icons.tsx';

interface HeaderProps {
    showLogout: boolean;
    onLogout: () => void;
}

export const Header: React.FC<HeaderProps> = ({ showLogout, onLogout }) => {
    const { logout } = useAuth();
    const [bannerVisible, setBannerVisible] = useState(true);

    const handleLogout = () => {
        logout();
        onLogout();
    };

    return (
        <>
            <header className="bg-white shadow-md">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex justify-between items-center h-16">
                        <div className="flex-shrink-0">
                            <h1 className="text-2xl font-bold text-slate-800">
                                <span className="text-blue-600">Medi</span>Notes
                            </h1>
                        </div>
                        {showLogout && (
                            <button
                                onClick={handleLogout}
                                className="inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md text-slate-600 bg-slate-100 hover:bg-slate-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition"
                            >
                                <PowerIcon className="h-5 w-5 mr-2" />
                                Logout
                            </button>
                        )}
                    </div>
                </div>
            </header>
            {bannerVisible && (
                 <div className="bg-yellow-100 border-l-4 border-yellow-500 text-yellow-700 p-4" role="alert">
                    <div className="flex">
                        <div className="py-1"><MegaphoneIcon className="h-6 w-6 text-yellow-500 mr-4" /></div>
                        <div className="flex-grow">
                            <p className="font-bold">Demo Only</p>
                            <p className="text-sm">This application is for demonstration purposes. Not for clinical use. Do not enter real Protected Health Information (PHI).</p>
                        </div>
                         <button onClick={() => setBannerVisible(false)} className="ml-4 text-yellow-600 hover:text-yellow-800 font-bold">&times;</button>
                    </div>
                </div>
            )}
        </>
    );
};