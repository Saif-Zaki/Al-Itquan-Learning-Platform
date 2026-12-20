import { ApiError, tokenStore, api, get, post, roleLabel, shortName, auth, branchesApi, quranApi } from '../../src/api';

const mockResponse = (ok: boolean, status: number, body: unknown, shouldThrowJson = false) =>
  ({
    ok,
    status,
    json: shouldThrowJson ? async () => { throw new Error('invalid json'); } : async () => body,
  }) as Response;

beforeEach(() => {
  localStorage.clear();
  jest.clearAllMocks();
  jest.restoreAllMocks();
});

describe('api helpers and tokenStore', () => {
  it('stores, reads, and clears the auth token', () => {
    expect(tokenStore.get()).toBeNull();
    tokenStore.set('abc');
    expect(tokenStore.get()).toBe('abc');
    tokenStore.clear();
    expect(tokenStore.get()).toBeNull();
  });

  it('maps user roles to display labels and extracts short names', () => {
    expect(roleLabel('STUDENT')).toBe('Student');
    expect(roleLabel('PARENT')).toBe('Parent');
    expect(roleLabel('SHEIKH')).toBe('Sheikh');
    expect(roleLabel('ADMIN')).toBe('Admin');

    expect(shortName('Sheikh Muhammad (Abu Ali)')).toBe('Abu Ali');
    expect(shortName('Omar Hassan')).toBe('Omar Hassan');
  });

  it('sends JSON requests with auth header and filters empty query parameters', async () => {
    tokenStore.set('tok-1');
    const fetchSpy = jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      mockResponse(true, 200, { success: true, data: { ok: true } }),
    );

    const data = await api('POST', '/items', { name: 'Book' }, { page: 1, empty: '', skip: undefined, nil: null });
    expect(data).toEqual({ ok: true });
    expect(fetchSpy).toHaveBeenCalledWith(
      '/api/v1/items?page=1',
      expect.objectContaining({
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok-1' },
        body: JSON.stringify({ name: 'Book' }),
      }),
    );
  });

  it('sends FormData without forcing Content-Type header', async () => {
    const fd = new FormData();
    fd.append('file', 'test');
    const fetchSpy = jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      mockResponse(true, 200, { success: true, data: { uploaded: true } }),
    );

    await api('POST', '/upload', fd);
    expect(fetchSpy.mock.calls[0][1]?.headers).toEqual({});
    expect(fetchSpy.mock.calls[0][1]?.body).toBe(fd);
  });

  it('throws ApiError with status 0 on network errors', async () => {
    jest.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new Error('offline'));
    await expect(get('/health')).rejects.toEqual(expect.objectContaining({ status: 0, message: 'Cannot reach the server. Is the backend running?' }));
  });

  it('throws ApiError on HTTP errors, success=false, and invalid JSON responses', async () => {
    jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce(mockResponse(false, 400, { message: 'Bad input' }));
    await expect(post('/test')).rejects.toMatchObject({ status: 400, message: 'Bad input' });

    jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce(mockResponse(false, 500, null, true));
    await expect(get('/boom')).rejects.toMatchObject({ status: 500, message: 'Request failed (500)' });

    jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce(mockResponse(true, 200, { success: false, message: 'Denied' }));
    await expect(get('/denied')).rejects.toBeInstanceOf(ApiError);
  });

  it('clears token and dispatches logout event only when 401 occurs with a stored token', async () => {
    const listener = jest.fn();
    window.addEventListener('alitqan:logout', listener);

    jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce(mockResponse(false, 401, { message: 'Unauthorized' }));
    await expect(get('/me')).rejects.toMatchObject({ status: 401 });
    expect(listener).not.toHaveBeenCalled();

    tokenStore.set('expired');
    jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce(mockResponse(false, 401, { message: 'Expired' }));
    await expect(get('/me')).rejects.toMatchObject({ status: 401 });
    expect(tokenStore.get()).toBeNull();
    expect(listener).toHaveBeenCalledTimes(1);

    window.removeEventListener('alitqan:logout', listener);
  });

  it('exposes auth, branchesApi, and quranApi endpoint wrappers', async () => {
    jest.spyOn(globalThis, 'fetch').mockImplementation(async () => mockResponse(true, 200, { success: true, data: {} }));

    await auth.login('a@b.com', 'pass');
    await auth.register({ role: 'STUDENT' });
    await auth.me();
    await auth.forgot('a@b.com');
    await auth.reset('tok', 'newpass123');
    await auth.resetWithOtp('a@b.com', '123456', 'newpass123');

    await branchesApi.listPublic();
    await branchesApi.list({ page: 1 });
    await branchesApi.create({ name: 'Cairo', code: 'CAI' });
    await branchesApi.update('1', { name: 'Giza' });
    await branchesApi.remove('1');

    await quranApi.surahs();
    await quranApi.editions();
    await quranApi.surah(1, { reciter: 'ar.alafasy' });
    await quranApi.juz(1, { translation: 'en.sahih' });
    await quranApi.search('mercy');

    expect(globalThis.fetch).toHaveBeenCalledTimes(16);
  });
});
