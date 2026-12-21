import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import HealthFacts from './HealthFacts';
import { getHealthFacts } from '../services/api';

vi.mock('../services/api', () => ({
  getHealthFacts: vi.fn(),
}));

describe('HealthFacts page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows a loading state while facts load', () => {
    getHealthFacts.mockReturnValue(new Promise(() => {}));
    render(<HealthFacts />);

    expect(screen.getByText('Loading health facts...')).toBeTruthy();
  });

  it('shows an empty state when the API returns no facts', async () => {
    getHealthFacts.mockResolvedValue([]);
    render(<HealthFacts />);

    expect(
      await screen.findByText(/No health facts match your current search/i),
    ).toBeTruthy();
  });

  it('shows an error state with a retry action when the API fails', async () => {
    getHealthFacts.mockRejectedValue(new Error('Service is unavailable.'));
    render(<HealthFacts />);

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Service is unavailable.');
    expect(screen.getByRole('button', { name: 'Try again' })).toBeTruthy();
    expect(screen.queryByText('Aging can change urinary habits')).toBeNull();
  });

  it('renders facts returned by the API', async () => {
    getHealthFacts.mockResolvedValue([
      {
        id: '11111111-1111-4111-8111-111111111101',
        title: 'Aging can change urinary habits',
        description: 'Some changes in urination can happen with age.',
        category: 'Prostate Health',
        source: 'NHS',
        source_url: 'https://www.nhs.uk/conditions/prostate-problems/',
        review_date: '2026-09-01',
      },
    ]);
    render(<HealthFacts />);

    expect(await screen.findByText('Aging can change urinary habits')).toBeTruthy();
    expect(screen.getByText('Source: NHS')).toBeTruthy();
    expect(screen.getByText('Reviewed: 2026-09-01')).toBeTruthy();
  });
});
