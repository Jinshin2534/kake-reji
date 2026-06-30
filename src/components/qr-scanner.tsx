import { Ionicons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useEffect, useRef } from 'react';
import { Modal, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui';
import { Spacing } from '@/constants/theme';

/** QR コードをカメラで読み取るモーダル（ネイティブ専用）。読み取った文字列を onScanned に渡す。 */
export function QrScanner({
  visible,
  onClose,
  onScanned,
}: {
  visible: boolean;
  onClose: () => void;
  onScanned: (data: string) => void;
}) {
  const insets = useSafeAreaInsets();
  const [permission, requestPermission] = useCameraPermissions();
  const handled = useRef(false);

  // モーダルを開くたびにスキャン済みフラグをリセット
  useEffect(() => {
    if (visible) handled.current = false;
  }, [visible]);

  const onBarcode = ({ data }: { data: string }) => {
    if (handled.current || !data) return;
    handled.current = true;
    onScanned(data.trim());
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.root}>
        {Platform.OS === 'web' ? (
          <Centered>
            <ThemedText style={{ color: '#fff', textAlign: 'center' }}>
              Web ではカメラ読み取りに対応していません。コードを手入力してください。
            </ThemedText>
          </Centered>
        ) : !permission ? (
          <Centered>
            <ThemedText style={{ color: '#fff' }}>カメラを準備中…</ThemedText>
          </Centered>
        ) : !permission.granted ? (
          <Centered>
            <Ionicons name="camera-outline" size={40} color="#fff" />
            <ThemedText style={{ color: '#fff', textAlign: 'center' }}>
              QR を読み取るにはカメラの許可が必要です。
            </ThemedText>
            <Button title="カメラを許可する" icon="camera" onPress={requestPermission} />
          </Centered>
        ) : (
          <>
            <CameraView
              style={StyleSheet.absoluteFill}
              facing="back"
              barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
              onBarcodeScanned={onBarcode}
            />
            {/* スキャン枠 */}
            <View style={styles.overlay} pointerEvents="none">
              <View style={styles.frame} />
              <ThemedText style={styles.hint}>合言葉の QR を枠に合わせてください</ThemedText>
            </View>
          </>
        )}

        {/* 閉じる */}
        <Pressable
          onPress={onClose}
          style={[styles.close, { top: insets.top + Spacing.md }]}
          hitSlop={10}>
          <Ionicons name="close" size={26} color="#fff" />
        </Pressable>
      </View>
    </Modal>
  );
}

function Centered({ children }: { children: React.ReactNode }) {
  return <View style={styles.centered}>{children}</View>;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000' },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.lg, padding: Spacing.xl },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.lg,
  },
  frame: {
    width: 240,
    height: 240,
    borderWidth: 3,
    borderColor: '#fff',
    borderRadius: 20,
    backgroundColor: 'transparent',
  },
  hint: { color: '#fff', fontWeight: '600' },
  close: {
    position: 'absolute',
    right: Spacing.lg,
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
});
