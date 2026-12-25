/**
 * Genuine Web Bluetooth GATT transport for communicating with compatible
 * SignalBridge Android / Shelter BLE peripherals when supported by the browser.
 * Never simulates Bluetooth delivery when hardware, permissions, or peer ACKs are missing.
 */

export const SIGNALBRIDGE_BLE_SERVICE_UUID = '73620001-5349-474e-414c-425249444745';
export const SIGNALBRIDGE_BLE_WRITE_CHAR_UUID = '73620002-5349-474e-414c-425249444745';
export const SIGNALBRIDGE_BLE_ACK_CHAR_UUID = '73620003-5349-474e-414c-425249444745';

export async function checkBleCapability() {
  if (typeof navigator === 'undefined' || !('bluetooth' in navigator)) {
    return {
      supported: false,
      available: false,
      reason: 'Web Bluetooth API is not supported in this browser (use Chrome/Edge Android/Desktop or the native Android app).',
    };
  }
  try {
    const avail =
      typeof navigator.bluetooth.getAvailability === 'function'
        ? await navigator.bluetooth.getAvailability()
        : true;
    return {
      supported: true,
      available: Boolean(avail),
      reason: avail
        ? 'Web Bluetooth hardware adapter detected. Compatible SignalBridge Android peripheral or Shelter Gateway required for nearby GATT transfer.'
        : 'Bluetooth radio appears turned off or unavailable on this device.',
    };
  } catch (err) {
    return {
      supported: true,
      available: false,
      reason: err?.message || 'Unable to query Bluetooth adapter.',
    };
  }
}

/**
 * Attempts an actual Web Bluetooth GATT packet transfer to an advertising
 * SignalBridge Android companion or shelter gateway device.
 * Returns { delivered: true } ONLY upon genuine GATT ACK characteristic verification.
 */
export async function sendPacketOverWebBluetooth(envelope) {
  if (typeof navigator === 'undefined' || !navigator.bluetooth) {
    return { delivered: false, reason: 'Web Bluetooth is unavailable in this browser.' };
  }

  let server = null;
  try {
    const device = await navigator.bluetooth.requestDevice({
      filters: [{ services: [SIGNALBRIDGE_BLE_SERVICE_UUID] }],
    });

    server = await device.gatt.connect();
    const service = await server.getPrimaryService(SIGNALBRIDGE_BLE_SERVICE_UUID);
    const writeChar = await service.getCharacteristic(SIGNALBRIDGE_BLE_WRITE_CHAR_UUID);
    const ackChar = await service
      .getCharacteristic(SIGNALBRIDGE_BLE_ACK_CHAR_UUID)
      .catch(() => null);

    const encoded = new TextEncoder().encode(JSON.stringify(envelope) + '\n');
    const CHUNK_SIZE = 180;
    for (let offset = 0; offset < encoded.byteLength; offset += CHUNK_SIZE) {
      const slice = encoded.slice(offset, offset + CHUNK_SIZE);
      await writeChar.writeValueWithResponse(slice);
    }

    // Require genuine ACK readback from peer peripheral when ACK characteristic is present
    let acknowledged = false;
    let ackText = '';
    if (ackChar) {
      const ackValue = await ackChar.readValue();
      ackText = new TextDecoder().decode(ackValue.buffer || ackValue).trim();
      acknowledged = ackText.includes(envelope.checksum) || ackText.includes(envelope.id);
    }

    return {
      delivered: acknowledged,
      relayed: acknowledged,
      peerName: device.name || device.id || 'BLE Peer Device',
      deviceName: device.name || device.id || 'BLE Peer Device',
      channel: 'ble_gatt',
      ackPayload: ackText,
      reason: acknowledged
        ? 'Peer device acknowledged BLE GATT packet receipt.'
        : 'Data written to GATT peripheral, but peer ACK checksum was not confirmed.',
    };
  } catch (err) {
    return {
      delivered: false,
      channel: 'ble_gatt',
      reason:
        err?.name === 'NotFoundError'
          ? 'No nearby SignalBridge BLE peripheral selected or found.'
          : err?.message || 'BLE transfer failed.',
    };
  } finally {
    if (server?.connected) {
      server.disconnect();
    }
  }
}
