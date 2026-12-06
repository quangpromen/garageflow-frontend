import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { UploadCloud } from 'lucide-react';
import { toast } from 'sonner';
import { getErrorMessage } from '@/shared/api/problemDetails';
import type { IntakeMediaSlot } from '@/shared/types/api';
import { Button, Modal } from '@/shared/ui';
import { cleanOptionalString } from '@/shared/utils/format';
import {
  confirmRoMediaUpload,
  presignRoMediaUpload,
  uploadFileToPresignedUrl,
} from './repairOrdersApi';
import { INTAKE_SLOT_LABEL } from './roBadges';

interface RoMediaUploadModalProps {
  open: boolean;
  roId: string;
  roNumber: string;
  onClose: () => void;
}

const SLOTS: IntakeMediaSlot[] = [
  'FrontLeft',
  'FrontRight',
  'RearLeft',
  'RearRight',
  'OdoCluster',
  'DamageExtra',
];

export function RoMediaUploadModal({
  open,
  roId,
  roNumber,
  onClose,
}: RoMediaUploadModalProps) {
  const queryClient = useQueryClient();

  const [slot, setSlot] = useState<IntakeMediaSlot>('FrontLeft');
  const [caption, setCaption] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setSlot('FrontLeft');
    setCaption('');
    setFile(null);
    setFormError(null);
  }, [open]);

  const mutation = useMutation({
    mutationFn: async () => {
      if (!file) throw new Error('Vui lòng chọn tệp ảnh.');
      const contentType = file.type || 'image/jpeg';

      // 1. Request Presigned Upload URL
      const presigned = await presignRoMediaUpload(roId, {
        category: 'Intake',
        slot,
        mediaType: 'Image',
        fileName: file.name,
        contentType,
        fileSizeBytes: file.size,
      });

      // 2. Direct PUT binary to MinIO S3
      await uploadFileToPresignedUrl(presigned.uploadUrl, file);

      // 3. Confirm upload metadata in DB
      return confirmRoMediaUpload(roId, {
        category: 'Intake',
        slot,
        mediaType: 'Image',
        objectKey: presigned.objectKey,
        contentType: presigned.contentType || contentType,
        fileSizeBytes: file.size,
        caption: cleanOptionalString(caption),
      });
    },
    onSuccess: () => {
      toast.success(`Đã tải ảnh ${INTAKE_SLOT_LABEL[slot]} lên MinIO cho ${roNumber}`);
      queryClient.invalidateQueries({ queryKey: ['erp'] });
      onClose();
    },
    onError: (err) => {
      setFormError(getErrorMessage(err));
    },
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    if (!file) {
      setFormError('Vui lòng chọn tệp ảnh từ máy tính để tải lên MinIO.');
      return;
    }
    mutation.mutate();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Tải ảnh Tiếp nhận Xe — ${roNumber}`}
      subtitle="Upload trực tiếp lên MinIO Object Storage qua Presigned URL"
      size="md"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={mutation.isPending}>
            Hủy
          </Button>
          <Button type="submit" form="ro-media-form" loading={mutation.isPending}>
            <UploadCloud className="w-4 h-4" />
            Tải ảnh lên MinIO
          </Button>
        </>
      }
    >
      <form id="ro-media-form" onSubmit={handleSubmit} className="space-y-4">
        {formError && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
            {formError}
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Vị trí góc chụp
          </label>
          <select
            value={slot}
            onChange={(e) => setSlot(e.target.value as IntakeMediaSlot)}
            className="w-full h-10 px-3 rounded-lg border border-[#E2E6EC] bg-white text-sm focus:outline-none focus:border-[#EA580C]"
          >
            {SLOTS.map((s) => (
              <option key={s} value={s}>
                {INTAKE_SLOT_LABEL[s]} ({s})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Chọn tệp ảnh <span className="text-red-500">*</span>
          </label>
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border file:border-[#E2E6EC] file:text-xs file:font-semibold file:bg-slate-50 hover:file:bg-slate-100"
          />
          {file && (
            <p className="text-[11px] text-slate-500 mt-1 font-mono-tech">
              {file.name} ({Math.round(file.size / 1024)} KB)
            </p>
          )}
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Mô tả ngắn (tùy chọn)
          </label>
          <input
            type="text"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Ví dụ: Cản trước góc phải xước nhẹ"
            className="w-full h-10 px-3 rounded-lg border border-[#E2E6EC] bg-white text-sm focus:outline-none focus:border-[#EA580C]"
          />
        </div>
      </form>
    </Modal>
  );
}
