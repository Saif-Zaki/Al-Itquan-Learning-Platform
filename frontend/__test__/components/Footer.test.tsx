import { fireEvent, render, screen } from '@testing-library/react';
import { Footer } from '../../src/components/Footer';

describe('Footer component', () => {
  it('renders brand details, contact links, and routes footer buttons', () => {
    const setRoute = jest.fn();
    render(<Footer setRoute={setRoute} />);

    expect(screen.getByText('support@alitqan.academy')).toBeInTheDocument();
    fireEvent.click(screen.getByText('QURAN & TAFSIR'));
    fireEvent.click(screen.getByText('Log in'));
    fireEvent.click(screen.getByText('Create your account'));

    expect(setRoute.mock.calls.map(([r]) => r)).toEqual(['quran', 'login', 'register']);
  });
});
