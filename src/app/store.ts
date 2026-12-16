import { catalogueApi } from '../services/catalogueApi';
import { configureStore } from '@reduxjs/toolkit';
import authReducer from '../features/auth/authSlice';

export const store = configureStore({
  reducer: { auth: authReducer, [catalogueApi.reducerPath]: catalogueApi.reducer },
  // Enable catalogue queries and cache invalidation.
  middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(catalogueApi.middleware),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
