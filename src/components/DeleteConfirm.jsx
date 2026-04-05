import React from "react";

function DeleteConfirm({ song, onConfirm, onCancel }) {
  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onCancel()}>
      <div className="modal modal-sm" role="dialog" aria-modal="true">
        <div className="modal-header">
          <h2 className="modal-title">🗑️ Delete Song</h2>
          <button className="modal-close" onClick={onCancel}>✕</button>
        </div>
        <div className="modal-body">
          <p className="delete-msg">
            Are you sure you want to remove <strong>"{song.title}"</strong> by <strong>{song.artist}</strong>?
            <br /><span className="delete-sub">This cannot be undone.</span>
          </p>
          <div className="modal-actions">
            <button className="btn btn-ghost" onClick={onCancel}>Cancel</button>
            <button className="btn btn-danger" onClick={onConfirm}>Delete</button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default DeleteConfirm;
