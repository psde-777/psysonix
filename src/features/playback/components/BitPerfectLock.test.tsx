import { beforeEach, describe, expect, it } from 'vitest';
import { BitPerfectLock } from './BitPerfectLock';
import { FsVolume } from '@/features/fullscreenPlayer/components/FsVolume';
import { renderWithProviders } from '@/test/helpers/renderWithProviders';
import { resetAllStores } from '@/test/helpers/storeReset';
import { useAuthStore } from '@/store/authStore';

beforeEach(() => {
  resetAllStores();
});

describe('BitPerfectLock', () => {
  it('renders its children untouched when bit-perfect is off', () => {
    useAuthStore.setState({ enableHiRes: false });
    const { getByText, container } = renderWithProviders(
      <BitPerfectLock><button>live control</button></BitPerfectLock>,
    );
    expect(getByText('live control')).toBeInTheDocument();
    expect(container.querySelector('[inert]')).toBeNull();
    expect(container.querySelector('[role="status"]')).toBeNull();
  });

  it('makes children inert and explains why when bit-perfect is on', () => {
    useAuthStore.setState({ enableHiRes: true });
    const { getByText, container } = renderWithProviders(
      <BitPerfectLock><button>live control</button></BitPerfectLock>,
    );
    const inert = container.querySelector('[inert]');
    expect(inert).not.toBeNull();
    expect(inert).toContainElement(getByText('live control'));
    expect(container.querySelector('[role="status"]')?.textContent).toMatch(/bit-perfect/i);
  });

  it('can hide the note while still locking', () => {
    useAuthStore.setState({ enableHiRes: true });
    const { container } = renderWithProviders(
      <BitPerfectLock note={false}><button>x</button></BitPerfectLock>,
    );
    expect(container.querySelector('[inert]')).not.toBeNull();
    expect(container.querySelector('[role="status"]')).toBeNull();
  });
});

describe('volume slider in bit-perfect mode', () => {
  it('is disabled with the bit-perfect reason, not the hub one', () => {
    useAuthStore.setState({ enableHiRes: true });
    const { getByLabelText, container } = renderWithProviders(<FsVolume />);
    expect(getByLabelText('Volume')).toBeDisabled();
    expect(container.textContent).toMatch(/bit-perfect/i);
    expect(container.textContent).not.toMatch(/on the device/i);
  });
});
