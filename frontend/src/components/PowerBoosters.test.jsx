// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import PowerBoosters, { powers } from './PowerBoosters';

afterEach(cleanup);

describe('PowerBoosters (3X removed)', () => {
  it('renders nothing and exposes no active boosters', () => {
    expect(powers).toEqual([]);
    const { container } = render(<PowerBoosters matchId={1} userId={1} />);
    expect(container.innerHTML).toBe('');
    expect(screen.queryByRole('button', { name: /3X/i })).toBeNull();
  });
});
