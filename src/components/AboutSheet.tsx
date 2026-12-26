import { BottomSheet } from './BottomSheet';
import { FocusIcon } from './Icons';

interface AboutSheetProps {
  open: boolean;
  onClose: () => void;
}

export function AboutSheet({ open, onClose }: AboutSheetProps) {
  return (
    <BottomSheet
      open={open}
      title="Giới thiệu"
      cancelLabel="Đóng"
      resizable={false}
      onClose={onClose}
    >
      <div className="about-hero">
        <div className="about-hero__mark" aria-hidden="true">
          <FocusIcon filled size={22} />
        </div>
        <h3 className="about-hero__name">FocusFlow</h3>
        <p className="about-hero__version">Phiên bản 2.0</p>
      </div>

      <p className="about-desc">
        Ứng dụng hỗ trợ học tập tập trung với danh sách việc học, đồng hồ Pomodoro và biểu đồ
        tiến độ 7 ngày. Dữ liệu được lưu cục bộ trên thiết bị.
      </p>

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
