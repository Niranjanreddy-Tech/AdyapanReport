import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockQuery = vi.fn();
const mockClientQuery = vi.fn();
const mockClientRelease = vi.fn();
const mockConnect = vi.fn();

vi.mock('../lib/db.js', () => ({
  query: (...args: unknown[]) => mockQuery(...args),
  getPool: () => ({
    connect: () => mockConnect(),
  }),
}));

import { deleteTeam } from './teamService.js';

describe('teamService.deleteTeam', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockClientQuery.mockResolvedValue({ rows: [] });
    mockConnect.mockResolvedValue({
      query: mockClientQuery,
      release: mockClientRelease,
    });
  });

  it('throws 404 when team does not exist', async () => {
    mockQuery.mockResolvedValueOnce([]);
    await expect(deleteTeam('missing-id')).rejects.toMatchObject({ status: 404 });
  });

  it('permanently deletes team when reportCount is 0', async () => {
    mockQuery
      .mockResolvedValueOnce([{ id: 't-1', name: 'Demo', slug: 'demo', is_active: true, created_at: '' }])
      .mockResolvedValueOnce([{ cnt: 0 }]);

    const res = await deleteTeam('t-1');
    expect(res).toEqual({ mode: 'deleted', teamId: 't-1', teamName: 'Demo', reportCount: 0 });
    expect(mockClientQuery).toHaveBeenCalledWith('begin');
    expect(mockClientQuery).toHaveBeenCalledWith('delete from teams where id = $1', ['t-1']);
    expect(mockClientQuery).toHaveBeenCalledWith('commit');
    expect(mockClientRelease).toHaveBeenCalled();
  });

  it('archives team and disables passcodes when reports exist and permanent is false', async () => {
    mockQuery
      .mockResolvedValueOnce([{ id: '12345678-0000-0000-0000-000000000000', name: 'Demo', slug: 'demo', is_active: true, created_at: '' }])
      .mockResolvedValueOnce([{ cnt: 4 }]);

    const res = await deleteTeam('12345678-0000-0000-0000-000000000000');
    expect(res).toEqual({
      mode: 'archived',
      teamId: '12345678-0000-0000-0000-000000000000',
      teamName: 'Demo',
      reportCount: 4,
    });
    expect(mockClientQuery).toHaveBeenCalledWith(
      'update teams set is_active = false, slug = $2 where id = $1',
      ['12345678-0000-0000-0000-000000000000', 'demo--archived-12345678'],
    );
    expect(mockClientQuery).toHaveBeenCalledWith(
      'update team_passcodes set is_active = false where team_id = $1',
      ['12345678-0000-0000-0000-000000000000'],
    );
    expect(mockClientQuery).toHaveBeenCalledWith('commit');
  });

  it('deletes reports and team when permanent is true', async () => {
    mockQuery
      .mockResolvedValueOnce([{ id: 't-1', name: 'Demo', slug: 'demo', is_active: true, created_at: '' }])
      .mockResolvedValueOnce([{ cnt: 3 }]);

    const res = await deleteTeam('t-1', { permanent: true });
    expect(res).toEqual({ mode: 'deleted', teamId: 't-1', teamName: 'Demo', reportCount: 3 });
    expect(mockClientQuery).toHaveBeenCalledWith('delete from reports where team_id = $1', ['t-1']);
    expect(mockClientQuery).toHaveBeenCalledWith('delete from teams where id = $1', ['t-1']);
    expect(mockClientQuery).toHaveBeenCalledWith('commit');
  });
});
