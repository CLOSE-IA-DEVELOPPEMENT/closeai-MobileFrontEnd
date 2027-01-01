import type { CameraView } from 'expo-camera';
import { useCallback, useRef, useState } from 'react';
import type { CapturedPhoto } from '../models/assistance.type';
import { removePhoto, savePhoto } from '../services/photoFileService';
import { choosePictureSize } from '../utils/pictureSize';

// Prise de vue, puis photo en attente d'annotation.
export function usePhotoCapture() {
  const cameraRef = useRef<CameraView>(null);
  const sizeAsked = useRef(false);
  const [pictureSize, setPictureSize] = useState<string>();
  const [photo, setPhoto] = useState<CapturedPhoto | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);

  const onReady = useCallback(async () => {
    if (sizeAsked.current) return;
    sizeAsked.current = true;
    try {
      setPictureSize(choosePictureSize((await cameraRef.current?.getAvailablePictureSizesAsync()) ?? []));
    } catch {
      // taille par défaut du téléphone
    }
  }, []);

  const capture = useCallback(async () => {
    setIsCapturing(true);
    setHasFailed(false);
    try {
      const picture = await cameraRef.current?.takePictureAsync({ quality: 0.8 });
      if (picture) setPhoto({ uri: picture.uri, width: picture.width, height: picture.height });
      else setHasFailed(true);
    } catch {
      setHasFailed(true);
    } finally {
      setIsCapturing(false);
    }
  }, []);

  const discard = useCallback(() => {
    if (photo) removePhoto(photo.uri);
    setPhoto(null);
  }, [photo]);

  // Enregistre l'image annotée, l'envoie, puis efface les copies du téléphone.
  const submit = useCallback(
    async (base64: string, send: (uri: string) => Promise<boolean>) => {
      setHasFailed(false);
      let uri: string;
      try {
        uri = savePhoto(base64);
      } catch {
        setHasFailed(true);
        return;
      }
      const sent = await send(uri);
      removePhoto(uri);
      if (sent) discard();
    },
    [discard],
  );

  return {
    cameraRef,
    pictureSize,
    onReady,
    photo,
    isCapturing,
    hasFailed,
    fail: () => setHasFailed(true),
    capture,
    discard,
    submit,
  };
}
