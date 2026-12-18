import { createRoot } from '@wordpress/element';
import ParkingStep2 from 'booking-preview/ParkingStep2';
import { useCarparkStore } from 'booking-preview/useCarparkStore';

const mount = document.querySelector('[data-parking-preview]');
async function renderPreview() {
  const response = await fetch('assets/parking-layout.json');
  if (!response.ok) throw new Error('Parking layout unavailable');
  const spaces = await response.json();
  const store = useCarparkStore.getState();
  useCarparkStore.setState({
    spaces,
    location: spaces[0].location.slug,
    startDate: '2026-12-21',
    startTime: '09:00',
    endDate: '2026-12-22',
    endTime: '18:00',
    hasChecked: true,
    occupiedIds: spaces.filter((space, index) => index % 9 === 3).map(space => space.id),
    carSlots: [store.carSlots[0], { ...store.carSlots[0], carIndex: 1 }],
  });
  createRoot(mount).render(
    <ParkingStep2
      onBack={() => location.assign('carpark.html')}
      onNext={() => location.assign('parking-details.html')}
    />
  );
}
renderPreview().catch(() => {
  mount.textContent = 'โหลดผังช่องจอดสำหรับพรีวิวไม่ได้';
});
