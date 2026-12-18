import { catalogueApi } from '../services/catalogueApi';
import { configureStore, createListenerMiddleware } from '@reduxjs/toolkit';
import authReducer, { sessionExpired } from '../features/auth/authSlice';

const sessionListener = createListenerMiddleware()
sessionListener.startListening({
  actionCreator: sessionExpired,
  // Prevent another administrator on this page from inheriting cached data.
  effect: (_action, listener) => { listener.dispatch(catalogueApi.util.resetApiState()) },
})

export const store = configureStore({
  devTools: false,
  reducer: { auth: authReducer, [catalogueApi.reducerPath]: catalogueApi.reducer },
  // Enable catalogue queries and cache invalidation.
  middleware: (getDefaultMiddleware) => getDefaultMiddleware().prepend(sessionListener.middleware).concat(catalogueApi.middleware),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
