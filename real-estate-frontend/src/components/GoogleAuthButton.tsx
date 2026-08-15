import React, { useState } from 'react';
import { GoogleLogin } from '@react-oauth/google';
import api from '../api/axios';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

export const GoogleAuthButton = () => {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);

  const handleSuccess = async (credentialResponse: any) => {
    setIsLoading(true);
    try {
      // Send the raw Google ID token to the backend
      const response = await api.post('/auth/google', {
        token: credentialResponse.credential
      });

      // Backend returns session token and user profile
      localStorage.setItem('token', response.data.token);
      localStorage.setItem('user', JSON.stringify(response.data.user));

      toast.success('Successfully logged in with Google!');
      navigate('/');
    } catch (error: any) {
      console.error('Google Auth Error:', error);
      toast.error(error.response?.data?.error || 'Failed to authenticate with Google');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex justify-center w-full">
      {isLoading ? (
        <div className="py-2">Authenticating...</div>
      ) : (
        <GoogleLogin
          onSuccess={handleSuccess}
          onError={() => {
            console.error('Google Login Failed');
            toast.error('Google Login Failed');
          }}
          useOneTap
          shape="pill"
          size="large"
          width="100%"
        />
      )}
    </div>
  );
};
