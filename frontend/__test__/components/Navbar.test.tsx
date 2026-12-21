import { fireEvent, render, screen } from '@testing-library/react';
import { Navbar } from '../../src/components/Navbar';
import { I18nContext, createTranslator } from '../../src/i18n';

const renderNavbar = (arabic = false, setArabic = jest.fn(), setRoute = jest.fn()) =>
  render(
    <I18nContext.Provider value={{ lang: arabic ? 'ar' : 'en', arabic, setArabic, t: createTranslator(arabic ? 'ar' : 'en') }}>
      <Navbar setRoute={setRoute} />
    </I18nContext.Provider>,
  );

describe('Navbar component', () => {
  it('navigates when header buttons are clicked', () => {
    const setRoute = jest.fn();
    renderNavbar(false, jest.fn(), setRoute);

    fireEvent.click(screen.getByText('Home'));
    fireEvent.click(screen.getByText('Quran'));
    fireEvent.click(screen.getByText('Log in'));
    fireEvent.click(screen.getByText('Get started'));

    expect(setRoute.mock.calls.map(([r]) => r)).toEqual(['home', 'quran', 'login', 'register']);
  });

  it('toggles language in both English and Arabic states', () => {
    const setArabic = jest.fn();
    const { rerender } = renderNavbar(false, setArabic);
    fireEvent.click(screen.getByLabelText('Toggle language'));
    expect(setArabic).toHaveBeenCalledWith(true);

    rerender(
      <I18nContext.Provider value={{ lang: 'ar', arabic: true, setArabic, t: createTranslator('ar') }}>
        <Navbar setRoute={jest.fn()} />
      </I18nContext.Provider>,
    );
    expect(screen.getByText('EN')).toBeInTheDocument();
  });

  it('opens and closes the mobile navigation drawer', () => {
    const { container } = renderNavbar();
    const nav = container.querySelector('nav')!;
    const menuBtn = screen.getByLabelText('Toggle menu');

    expect(nav.className).toBe('nav-center');
    fireEvent.click(menuBtn);
    expect(nav.className).toBe('nav-center open');

    fireEvent.click(screen.getByText('Programs'));
    expect(nav.className).toBe('nav-center');
    fireEvent.click(screen.getByText('How it works'));
    fireEvent.click(screen.getByText('About'));
  });
});
