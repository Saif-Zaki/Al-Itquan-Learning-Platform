import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { tokenStore } from '../../src/api';
import {
  AdminPager,
  Button,
  Icon,
  Logo,
  Panel,
  RowList,
  fmtDate,
  fmtFileSize,
  hhmm,
  idOf,
  joinLecture,
  joinWindowMessage,
  lectureDetails,
  list,
  nm,
  openMaterial,
  useLoad,
} from '../../src/components/ui';

beforeEach(() => {
  localStorage.clear();
  location.hash = '';
  jest.restoreAllMocks();
});

describe('ui helper functions', () => {
  it('extracts arrays from list responses', () => {
    expect(list([1, 2])).toEqual([1, 2]);
    expect(list({ items: [3] })).toEqual([3]);
    expect(list({ students: [4] })).toEqual([4]);
    expect(list({ history: { items: [5] } })).toEqual([5]);
    expect(list(null)).toEqual([]);
  });

  it('formats dates, times, names, ids, and file sizes', () => {
    expect(fmtDate()).toBe('');
    expect(fmtDate('2026-12-20T15:00:00Z')).toBeTruthy();
    expect(hhmm()).toBe('•');
    expect(hhmm('2026-12-20T15:00:00Z')).toBeTruthy();
    expect(nm({ fullName: 'Omar (Al-Hafiz)' })).toBe('Al-Hafiz');
    expect(nm({})).toBe('');
    expect(idOf({ _id: 'a' })).toBe('a');
    expect(idOf({ id: 'b' })).toBe('b');
    expect(idOf(undefined)).toBeUndefined();
    expect(fmtFileSize(0)).toBe('');
    expect(fmtFileSize(500)).toBe('500 B');
    expect(fmtFileSize(2048)).toBe('2.0 KB');
    expect(fmtFileSize(2 * 1024 * 1024)).toBe('2.0 MB');
  });

  it('formats lecture details and join window messages', () => {
    const details = lectureDetails({
      startsAt: '2026-12-20T15:00:00Z',
      endsAt: '2026-12-20T16:00:00Z',
      classGroup: { course: { title: 'Hifz' }, groupName: 'Group A', sheikh: { fullName: 'Sheikh Ali' } },
    });
    expect(details).toContain('Hifz');
    expect(details).toContain('Group A');
    expect(details).toContain('Sheikh Ali');

    const minimal = lectureDetails({ startsAt: '2026-12-20T15:00:00Z' });
    expect(minimal).toContain('Sheikh not assigned');

    expect(joinWindowMessage({ joinAvailable: true, status: 'SCHEDULED' })).toBe('');
    expect(joinWindowMessage({ joinAvailable: false, status: 'COMPLETED' })).toBe('');
    expect(joinWindowMessage({ status: 'SCHEDULED' })).toBe('Meeting link will be available before the lecture starts.');
    expect(joinWindowMessage({ status: 'RESCHEDULED', joinAvailableAt: new Date(Date.now() + 60_000).toISOString() })).toContain('opens');
    expect(joinWindowMessage({ status: 'SCHEDULED', joinAvailableAt: new Date(Date.now() - 60_000).toISOString() })).toBe('Meeting link is not available at this time.');
  });

  it('joins a lecture by opening the returned meet link', async () => {
    const openSpy = jest.spyOn(window, 'open').mockImplementation(() => null);
    jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({ success: true, data: { meetLink: 'https://meet.test/room' } }),
    } as Response);

    await joinLecture('lec-1');
    expect(openSpy).toHaveBeenCalledWith('https://meet.test/room', '_blank', 'noopener');
  });

  it('opens link materials, downloads blobs, and handles download errors', async () => {
    const openSpy = jest.spyOn(window, 'open').mockImplementation(() => null);
    const createObj = jest.fn(() => 'blob:mock-url');
    const revokeObj = jest.fn();
    Object.defineProperty(URL, 'createObjectURL', { value: createObj, configurable: true });
    Object.defineProperty(URL, 'revokeObjectURL', { value: revokeObj, configurable: true });

    tokenStore.set('tok');
    jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      headers: new Headers({ 'content-type': 'application/json' }),
      json: async () => ({ data: { url: 'https://example.com/notes.pdf' } }),
    } as unknown as Response);
    await openMaterial('m1');
    expect(openSpy).toHaveBeenCalledWith('https://example.com/notes.pdf', '_blank', 'noopener');

    jest.useFakeTimers();
    jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      headers: new Headers({ 'content-type': 'application/pdf' }),
      blob: async () => new Blob(['pdf']),
    } as unknown as Response);
    await openMaterial('m2');
    expect(createObj).toHaveBeenCalled();
    jest.advanceTimersByTime(60_000);
    expect(revokeObj).toHaveBeenCalledWith('blob:mock-url');
    jest.useRealTimers();

    tokenStore.clear();
    jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: false,
      json: async () => ({ message: 'No access' }),
    } as unknown as Response);
    await expect(openMaterial('m3')).rejects.toThrow('No access');

    jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: false,
      json: async () => { throw new Error('bad'); },
    } as unknown as Response);
    await expect(openMaterial('m4')).rejects.toThrow('Download failed');
  });
});

describe('ui components and useLoad hook', () => {
  it('renders Icon, Logo, Button, Panel, and AdminPager', () => {
    const onAction = jest.fn();
    const onPage = jest.fn();
    render(
      <>
        <Icon name="home" />
        <Icon name="unknown-icon" />
        <Logo light />
        <Button onClick={onAction} variant="ghost">Click me</Button>
        <Panel title="Summary" action="View all" onAction={onAction}><p>Body</p></Panel>
        <Panel title="Simple"><p>Only body</p></Panel>
        <AdminPager page={1} pages={3} onChange={onPage} />
      </>,
    );

    fireEvent.click(screen.getByLabelText('Al-Itqan home'));
    expect(location.hash).toBe('#home');
    fireEvent.click(screen.getByText('Click me'));
    fireEvent.click(screen.getByText(/View all/));
    expect(onAction).toHaveBeenCalledTimes(2);
    expect(screen.getByText('Previous')).toBeDisabled();
    fireEvent.click(screen.getByText('Next'));
    expect(onPage).toHaveBeenCalledWith(2);

    const { rerender } = render(<AdminPager page={3} pages={3} onChange={onPage} />);
    expect(screen.getAllByText('Next')[1]).toBeDisabled();
    fireEvent.click(screen.getAllByText('Previous')[1]);
    expect(onPage).toHaveBeenCalledWith(2);
    rerender(<AdminPager page={2} pages={3} onChange={onPage} />);
  });

  it('renders RowList empty state and handles action success and errors', async () => {
    const flash = jest.fn();
    const reload = jest.fn();

    const { rerender } = render(<RowList rows={[]} empty="Nothing here" flash={flash} reload={reload} />);
    expect(screen.getByText('Nothing here')).toBeInTheDocument();

    rerender(
      <RowList
        empty="Empty"
        flash={flash}
        reload={reload}
        rows={[
          {
            key: 'r1',
            title: 'Lecture 1',
            sub: 'Today',
            badge: 'LIVE',
            actions: [
              { label: 'Pass', run: async () => {} },
              { label: 'FailErr', run: async () => { throw new Error('Oops'); } },
              { label: 'FailRaw', run: async () => { throw 'raw'; } },
            ],
          },
        ]}
      />,
    );

    fireEvent.click(screen.getByText('Pass'));
    await waitFor(() => expect(reload).toHaveBeenCalledTimes(1));

    fireEvent.click(screen.getByText('FailErr'));
    await waitFor(() => expect(flash).toHaveBeenCalledWith('Oops'));

    fireEvent.click(screen.getByText('FailRaw'));
    await waitFor(() => expect(flash).toHaveBeenCalledWith('Action failed'));
  });

  it('handles loading, success, Error, and non-Error rejection in useLoad', async () => {
    const ok = renderHook(() => useLoad(async () => 'loaded', []));
    expect(ok.result.current.loading).toBe(true);
    await waitFor(() => expect(ok.result.current.loading).toBe(false));
    expect(ok.result.current.data).toBe('loaded');

    const failErr = renderHook(() => useLoad(async () => { throw new Error('boom'); }, []));
    await waitFor(() => expect(failErr.result.current.loading).toBe(false));
    expect(failErr.result.current.error).toBe('boom');

    const failRaw = renderHook(() => useLoad(async () => { throw 'bad'; }, []));
    await waitFor(() => expect(failRaw.result.current.loading).toBe(false));
    expect(failRaw.result.current.error).toBe('Failed to load');

    await act(async () => {
      ok.unmount();
    });
  });
});
