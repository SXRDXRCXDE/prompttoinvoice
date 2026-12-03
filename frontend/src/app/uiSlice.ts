import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

interface UiState {
  mobileSidebarOpen: boolean;
  bannerError: string | null;
}

const initialState: UiState = {
  mobileSidebarOpen: false,
  bannerError: null,
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    setMobileSidebarOpen(state, action: PayloadAction<boolean>) {
      state.mobileSidebarOpen = action.payload;
    },
    toggleMobileSidebar(state) {
      state.mobileSidebarOpen = !state.mobileSidebarOpen;
    },
    setBannerError(state, action: PayloadAction<string | null>) {
      state.bannerError = action.payload;
    },
    clearBannerError(state) {
      state.bannerError = null;
    },
  },
});

export const {
  setMobileSidebarOpen,
  toggleMobileSidebar,
  setBannerError,
  clearBannerError,
} = uiSlice.actions;

export default uiSlice.reducer;
