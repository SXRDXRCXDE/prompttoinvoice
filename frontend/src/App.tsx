import { useEffect } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { setBannerError } from '@/app/uiSlice';
import {
  fetchCurrentUser,
  forceLogoutWithMessage,
  logout,
} from '@/features/auth/authSlice';
import { AppRouter } from '@/routes/AppRouter';
import { getStoredToken, setApiAuthHandlers } from '@/services/api';

function App() {
  const dispatch = useAppDispatch();
  const isInitialized = useAppSelector((state) => state.auth.isInitialized);

  useEffect(() => {
    setApiAuthHandlers({
      onUnauthorized: () => {
        dispatch(logout());
      },
      onForbidden: (message) => {
        if (message.toLowerCase().includes('blocked')) {
          dispatch(forceLogoutWithMessage(message));
        } else {
          dispatch(setBannerError(message));
        }
      },
    });
  }, [dispatch]);

  useEffect(() => {
    if (!isInitialized && getStoredToken()) {
      void dispatch(fetchCurrentUser());
    }
  }, [dispatch, isInitialized]);

  return (
    <BrowserRouter>
      <AppRouter />
    </BrowserRouter>
  );
}

export default App;
