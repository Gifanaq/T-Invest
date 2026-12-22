import { AxiosError, AxiosHeaders, CanceledError } from 'axios';

import { apiClient, apiRequest } from './client';

describe('apiRequest', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('uses the configured client and returns response data', async () => {
    vi.spyOn(apiClient, 'request').mockResolvedValue({ data: { status: 'ok' } });

    expect(await apiRequest('/health')).toEqual({ status: 'ok' });
    expect(apiClient.request).toHaveBeenCalledWith({ url: '/health' });
    expect(apiClient.defaults.withCredentials).toBe(true);
  });

  it('handles an empty logout response without parsing JSON', async () => {
    vi.spyOn(apiClient, 'request').mockResolvedValue({ status: 204, data: '' });
    await expect(
      apiRequest<undefined>('/auth/logout', { method: 'POST' }),
    ).resolves.toBeUndefined();
  });

  it('preserves the server message and status', async () => {
    const config = { headers: new AxiosHeaders() };
    vi.spyOn(apiClient, 'request').mockRejectedValue(
      new AxiosError('Conflict', 'ERR_BAD_REQUEST', config, undefined, {
        config,
        headers: {},
        status: 409,
        statusText: 'Conflict',
        data: { detail: 'Dataset is not ready' },
      }),
    );
    await expect(apiRequest('/runs')).rejects.toMatchObject({
      status: 409,
      message: 'Dataset is not ready',
    });
  });

  it('preserves field validation errors', async () => {
    const config = { headers: new AxiosHeaders() };
    const issue = { loc: ['body', 'seed'], msg: 'Invalid seed', type: 'value_error' };
    vi.spyOn(apiClient, 'request').mockRejectedValue(
      new AxiosError('Validation failed', 'ERR_BAD_REQUEST', config, undefined, {
        config,
        headers: {},
        status: 422,
        statusText: 'Unprocessable Entity',
        data: { detail: [issue] },
      }),
    );
    await expect(apiRequest('/runs')).rejects.toMatchObject({
      status: 422,
      issues: [issue],
      message: 'Invalid seed',
    });
  });

  it('distinguishes network errors from HTTP errors', async () => {
    vi.spyOn(apiClient, 'request').mockRejectedValue(
      new AxiosError('Network error', 'ERR_NETWORK'),
    );
    await expect(apiRequest('/health')).rejects.toMatchObject({
      status: null,
      code: 'ERR_NETWORK',
    });
  });

  it('preserves cancellation', async () => {
    const error = new CanceledError();
    vi.spyOn(apiClient, 'request').mockRejectedValue(error);
    await expect(apiRequest('/health')).rejects.toBe(error);
  });
});
