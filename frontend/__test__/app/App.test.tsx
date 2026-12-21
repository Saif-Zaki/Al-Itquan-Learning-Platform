import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import App from '../../src/App';
import { auth, tokenStore } from '../../src/api';

jest.mock('../../src/pages/HomePage', () => {
  const { useI18n } = require('../../src/i18n');
  return {
    HomePage: ({ setRoute }: { setRoute: (r: string) => void }) => {
      const { arabic, setArabic } = useI18n();
      return (
        <div>
          <span>HomeStub</span>
          <button onClick={() => setRoute('quran')}>GoQuran</button>
          <button onClick={() => setArabic(!arabic)}>FlipLang</button>
        </div>
      );
    },
  };
});

jest.mock('../../src/pages/QuranPage', () => ({
  QuranPage: () => <div>QuranStub</div>,
}));

jest.mock('../../src/pages/AuthPage', () => ({
  AuthPage: ({ mode, onAuthed, resetToken }: { mode: string; onAuthed: (u: any) => void; resetToken: string }) => (
    <div>
      <span>AuthStub:{mode}:{resetToken}</span>
      <button onClick={() => onAuthed({ id: 'u1', fullName: 'Ali', email: 'a@b.com', role: 'STUDENT' })}>DoLogin</button>
    </div>
  ),
}));

jest.mock('../../src/components/dashboard/Dashboard', () => ({
  Dashboard: ({ onLogout }: { onLogout: () => void }) => (
    <div>
      <span>DashboardStub</span>
      <button onClick={onLogout}>DoLogout</button>
    </div>
  ),
}));

beforeEach(() => {
  localStorage.clear();
  location.hash = '';
  history.replaceState(null, '', '/');
  jest.restoreAllMocks();
});

describe('App routing and session lifecycle', () => {
  it('renders Home by default, switches routes via buttons and hashchange, and toggles RTL', () => {
    render(<App />);
    expect(screen.getByText('HomeStub')).toBeInTheDocument();
    expect(document.documentElement.dir).toBe('ltr');

    fireEvent.click(screen.getByText('FlipLang'));
    expect(document.documentElement.dir).toBe('rtl');
    expect(document.documentElement.lang).toBe('ar');
    expect(localStorage.getItem('alitqan.lang')).toBe('ar');

    fireEvent.click(screen.getByText('FlipLang'));
    expect(document.documentElement.dir).toBe('ltr');

    fireEvent.click(screen.getByText('GoQuran'));
    expect(screen.getByText('QuranStub')).toBeInTheDocument();

    act(() => {
      location.hash = 'register';
      window.dispatchEvent(new Event('hashchange'));
    });
    expect(screen.getByText('AuthStub:register:')).toBeInTheDocument();
  });

  it('guards #dashboard when signed out and supports login/logout flow', () => {
    location.hash = 'dashboard';
    render(<App />);
    expect(screen.getByText('AuthStub:login:')).toBeInTheDocument();

    fireEvent.click(screen.getByText('DoLogin'));
    expect(screen.getByText('DashboardStub')).toBeInTheDocument();

    act(() => {
      location.hash = 'login';
      window.dispatchEvent(new Event('hashchange'));
    });
    expect(screen.getByText('DashboardStub')).toBeInTheDocument();

    fireEvent.click(screen.getByText('DoLogout'));
    expect(screen.getByText('HomeStub')).toBeInTheDocument();
  });

  it('restores a valid session on boot and handles global logout event', async () => {
    tokenStore.set('valid-token');
    jest.spyOn(auth, 'me').mockResolvedValueOnce({ id: 'u1', fullName: 'Ali', email: 'a@b.com', role: 'STUDENT' });
    location.hash = 'dashboard';

    render(<App />);
    expect(screen.getByText('Loading…')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText('DashboardStub')).toBeInTheDocument());

    act(() => {
      window.dispatchEvent(new Event('alitqan:logout'));
    });
    expect(screen.getByText('AuthStub:login:')).toBeInTheDocument();
  });

  it('clears an invalid token on boot and parses reset-password URL token', async () => {
    tokenStore.set('bad-token');
    jest.spyOn(auth, 'me').mockRejectedValueOnce(new Error('expired'));
    history.replaceState(null, '', '/reset-password?token=abc123');

    render(<App />);
    await waitFor(() => expect(screen.getByText('AuthStub:reset:abc123')).toBeInTheDocument());
    expect(tokenStore.get()).toBeNull();
  });
});
