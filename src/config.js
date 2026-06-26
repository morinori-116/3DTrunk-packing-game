export async function loadVehicleConfig() {
  const response = await fetch('/config/vehicles.json');

  if (!response.ok) {
    throw new Error(`车辆配置加载失败：${response.status}`);
  }

  const data = await response.json();
  const vehicle = data.vehicles.find((entry) => entry.id === data.activeVehicleId) ?? data.vehicles[0];

  if (!vehicle) {
    throw new Error('vehicles.json 中没有可用车辆配置');
  }

  return vehicle;
}
