// ========================================
// 知识库上传组件
// 功能：上传文件到知识库
// ========================================

import { Upload, FileText, X, Check, AlertCircle } from 'lucide-react';
import { useState, useRef } from 'react';
import { ragAPI } from '@api';
import { useRAGStore } from '@store';
import '@styles/components.css';

function UploadComponent() {
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState(null); // 'success' | 'error' | null
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef(null);

  const { addFile, fileCount } = useRAGStore();

  const handleFileSelect = async (file) => {
    // 验证文件类型
    const allowedTypes = ['.txt', '.md', '.pdf'];
    const fileExt = '.' + file.name.split('.').pop().toLowerCase();
    if (!allowedTypes.includes(fileExt)) {
      setUploadStatus('error');
      setTimeout(() => setUploadStatus(null), 3000);
      return;
    }

    // 验证文件大小 (10MB)
    const maxSize = 10 * 1024 * 1024;
    if (file.size > maxSize) {
      setUploadStatus('error');
      setTimeout(() => setUploadStatus(null), 3000);
      return;
    }

    setUploading(true);
    setUploadStatus(null);

    try {
      // 读取文件内容
      const text = await file.text();

      // 上传到后端
      const response = await ragAPI.uploadFile(file);

      // 更新状态
      addFile({ name: file.name, size: file.size });
      setUploadStatus('success');
      setTimeout(() => setUploadStatus(null), 3000);
    } catch (err) {
      console.error('文件上传失败:', err);
      setUploadStatus('error');
      setTimeout(() => setUploadStatus(null), 3000);
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelect(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      handleFileSelect(e.target.files[0]);
    }
  };

  return (
    <div className="upload-container">
      <div
        className={`upload-area ${dragActive ? 'drag-active' : ''} ${uploadStatus}`}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
      >
        <input
          ref={fileInputRef}
          type="file"
          className="upload-input"
          accept=".txt,.md,.pdf"
          onChange={handleChange}
          disabled={uploading}
        />

        {uploading ? (
          <div className="upload-status uploading">
            <div className="spinner" />
            <p>上传中...</p>
          </div>
        ) : uploadStatus === 'success' ? (
          <div className="upload-status success">
            <Check size={32} />
            <p>上传成功！</p>
          </div>
        ) : uploadStatus === 'error' ? (
          <div className="upload-status error">
            <AlertCircle size={32} />
            <p>上传失败，请重试</p>
          </div>
        ) : (
          <div className="upload-prompt">
            <Upload size={32} />
            <p>点击或拖拽文件到此处</p>
            <span className="upload-hint">支持 .txt, .md, .pdf (最大 10MB)</span>
          </div>
        )}
      </div>
    </div>
  );
}

export default UploadComponent;
