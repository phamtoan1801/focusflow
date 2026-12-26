import { useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import type { AppIconTheme } from '../types';
import { APP_ICON_ORDER, APP_ICON_PALETTES, AppIcon } from './AppIcon';
import { BottomSheet } from './BottomSheet';
import { CheckIcon, DownloadIcon, UploadIcon } from './Icons';

interface AboutSheetProps {
  open: boolean;
  appIcon: AppIconTheme;
  onSelectAppIcon: (theme: AppIconTheme) => void;
  onExportBackup: () => void;
  onImportBackup: (rawText: string) => { ok: true; summary: string } | { ok: false; error: string };
  onClose: () => void;
}

export function AboutSheet({
  open,
  appIcon,
  onSelectAppIcon,
  onExportBackup,
  onImportBackup,
  onClose,
}: AboutSheetProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [backupMsg, setBackupMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(
    null
  );

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const res = onImportBackup(text);
      if (res.ok) {
        setBackupMsg({ kind: 'ok', text: res.summary });
      } else {
        setBackupMsg({ kind: 'err', text: res.error });
      }
    };
    reader.onerror = () => {
      setBackupMsg({ kind: 'err', text: 'Không thể đọc tệp đã chọn.' });
    };
    reader.readAsText(file);
  }

  return (
    <BottomSheet
      open={open}
      title="Giới thiệu"
      cancelLabel="Đóng"
      resizable
      initialDetent="large"
      onClose={() => {
        setBackupMsg(null);
        onClose();
      }}
    >
      <div className="about-hero">
        <AppIcon theme={appIcon} size={64} className="about-hero__icon" />
        <h3 className="about-hero__name">FocusFlow</h3>
        <p className="about-hero__version">Phiên bản 3.0</p>
      </div>

      <p className="about-desc">
        Ứng dụng hỗ trợ học tập tập trung với danh sách việc học, đồng hồ Pomodoro và biểu đồ
        tiến độ 7 ngày. Dữ liệu được lưu cục bộ trên thiết bị.
      </p>

      <div className="settings-section-label">Biểu tượng ứng dụng</div>
      <div className="icon-picker-grid" role="group" aria-label="Chọn biểu tượng ứng dụng">
        {APP_ICON_ORDER.map((themeId) => {
          const palette = APP_ICON_PALETTES[themeId];
          const selected = appIcon === themeId;
          return (
            <button
              key={themeId}
              type="button"
              className={`icon-picker-item${selected ? ' is-selected' : ''}`}
              aria-pressed={selected}
              onClick={() => onSelectAppIcon(themeId)}
            >
              <AppIcon theme={themeId} size={40} />
              <span className="icon-picker-item__label">{palette.label}</span>
              {selected && (
                <span className="icon-picker-item__badge" aria-hidden="true">
                  <CheckIcon size={10} />
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="settings-section-label">Dữ liệu cục bộ</div>
      <div className="list">
        <button
          type="button"
          className="list-row"
          onClick={() => {
            onExportBackup();
            setBackupMsg({ kind: 'ok', text: 'Đã tải xuống bản sao lưu JSON.' });
          }}
        >
          <span className="about-settings-label">
            <DownloadIcon size={18} />
            <span>Xuất bản sao lưu (.json)</span>
          </span>
        </button>
        <button
          type="button"
          className="list-row"
          onClick={() => fileInputRef.current?.click()}
        >
          <span className="about-settings-label">
            <UploadIcon size={18} />
            <span>Nhập bản sao lưu (.json)</span>
          </span>
        </button>
      </div>
      <input
        ref={fileInputRef}
        type="file"
        accept="application/json,.json"
        className="visually-hidden"
        onChange={handleFileChange}
        aria-label="Chọn tệp sao lưu JSON"
      />
      {backupMsg && (
        <p
          className={`backup-feedback${backupMsg.kind === 'err' ? ' is-error' : ''}`}
          role="status"
        >
          {backupMsg.text}
        </p>
      )}

      <div className="settings-section-label">Thông tin</div>
      <div className="list" style={{ marginBottom: 0 }}>
        <div className="list-row">
          <span>Phát triển bởi</span>
          <span className="about-row-value">Lưu Phạm Toàn</span>
        </div>
        <div className="list-row">
          <span>Lưu trữ dữ liệu</span>
          <span className="about-row-value">Cục bộ (localStorage)</span>
        </div>
        <div className="list-row">
          <span>Giao diện</span>
          <span className="about-row-value">Sáng / Tối theo hệ thống</span>
        </div>
        <div className="list-row">
          <span>Thiết kế</span>
          <span className="about-row-value">Phong cách Apple HIG</span>
        </div>
      </div>
    </BottomSheet>
  );
}
