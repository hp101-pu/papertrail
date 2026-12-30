import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, NavLink, Outlet, Route, Routes } from 'react-router-dom';
import { api } from './api';
import { OrderPage } from './pages/OrderPage';
import { OrdersPage } from './pages/OrdersPage';
import { TodayPage } from './pages/TodayPage';
import { TrackPage } from './pages/TrackPage';
import { formatDate, useLoad } from './shared';
import './styles.css';

function TeamLayout() {
  const { data } = useLoad(api.today);
  return (
    <>
      <header>
        <strong>PaperTrail</strong>
        <nav>
          <NavLink to="/" end>Orders</NavLink>
          <NavLink to="/today">Today's picks</NavLink>
          <NavLink to="/track">Customer page</NavLink>
        </nav>
        {data && <span className="today">{formatDate(data.today)}</span>}
      </header>
      <main><Outlet /></main>
    </>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route element={<TeamLayout />}>
          <Route index element={<OrdersPage />} />
          <Route path="orders/:reference" element={<OrderPage />} />
          <Route path="today" element={<TodayPage />} />
          <Route path="*" element={<h1>Page not found</h1>} />
        </Route>
        {/* Customers get no team navigation. */}
        <Route path="track" element={<TrackPage />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
);
