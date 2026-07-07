import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { Camera, X, ZoomIn } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import {
  Alert,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';

import { AppButton } from '@/components/AppButton';
import { AppText } from '@/components/AppText';
import { AppColors } from '@/constants/colors';
import { deleteReceiptFile, receiptFileExists, saveReceiptFromUri } from '@/utils/receiptStorage';

interface ReceiptAttachmentProps {
  value: string | null;
  onChange: (uri: string | null) => void;
}

export function ReceiptAttachment({ value, onChange }: ReceiptAttachmentProps) {
  const [previewOpen, setPreviewOpen] = useState(false);
  const [displayUri, setDisplayUri] = useState<string | null>(null);

  useEffect(() => {
    async function check() {
      if (!value) {
        setDisplayUri(null);
        return;
      }
      const exists = await receiptFileExists(value);
      setDisplayUri(exists ? value : null);
    }
    void check();
  }, [value]);

  const handlePick = async () => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Permission needed', 'Allow photo library access to attach receipts.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.8,
        allowsEditing: Platform.OS === 'ios',
      });

      if (result.canceled || !result.assets[0]?.uri) return;

      Haptics.selectionAsync();
      if (value) {
        await deleteReceiptFile(value);
      }
      const savedUri = await saveReceiptFromUri(result.assets[0].uri);
      setDisplayUri(savedUri);
      onChange(savedUri);
    } catch {
      Alert.alert('Error', 'Failed to attach receipt.');
    }
  };

  const handleRemove = () => {
    Alert.alert('Remove Receipt', 'Remove the attached receipt?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          await deleteReceiptFile(value);
          setDisplayUri(null);
          onChange(null);
        },
      },
    ]);
  };

  return (
    <View style={styles.wrap}>
      <AppText variant="caption" style={styles.label}>
        Receipt
      </AppText>

      {displayUri ? (
        <View style={styles.previewWrap}>
          <Pressable onPress={() => setPreviewOpen(true)} style={styles.thumbnailBtn}>
            <Image source={{ uri: displayUri }} style={styles.thumbnail} contentFit="cover" />
            <View style={styles.zoomBadge}>
              <ZoomIn size={14} color="#fff" />
            </View>
          </Pressable>
          <View style={styles.previewActions}>
            <AppButton title="Change Photo" variant="secondary" onPress={handlePick} />
            <AppButton title="Remove" variant="ghost" onPress={handleRemove} />
          </View>
        </View>
      ) : (
        <Pressable onPress={handlePick} style={styles.attachBtn}>
          <Camera size={20} color={AppColors.primary} />
          <AppText variant="body" color={AppColors.primary} style={styles.attachText}>
            Attach Receipt
          </AppText>
        </Pressable>
      )}

      <Modal
        visible={previewOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setPreviewOpen(false)}>
        <View style={styles.modalBackdrop}>
          <Pressable style={styles.modalClose} onPress={() => setPreviewOpen(false)}>
            <X size={24} color="#fff" />
          </Pressable>
          {displayUri ? (
            <Image source={{ uri: displayUri }} style={styles.fullImage} contentFit="contain" />
          ) : null}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 8,
  },
  label: {
    fontWeight: '500',
    color: AppColors.textSecondary,
  },
  attachBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: AppColors.border,
    borderStyle: 'dashed',
    backgroundColor: AppColors.card,
  },
  attachText: {
    fontWeight: '600',
  },
  previewWrap: {
    gap: 10,
  },
  thumbnailBtn: {
    alignSelf: 'flex-start',
    position: 'relative',
  },
  thumbnail: {
    width: 120,
    height: 120,
    borderRadius: 12,
    backgroundColor: AppColors.border,
  },
  zoomBadge: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 12,
    padding: 4,
  },
  previewActions: {
    gap: 4,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.92)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalClose: {
    position: 'absolute',
    top: 56,
    right: 24,
    zIndex: 2,
    padding: 8,
  },
  fullImage: {
    width: '92%',
    height: '70%',
  },
});
