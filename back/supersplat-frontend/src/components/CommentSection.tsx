import { useState, useEffect } from 'react';
import api from '../utils/api';
import { useAuth } from '../contexts/AuthContext';
import './CommentSection.css';

interface CommentData {
  id: number;
  content: string;
  user: { id: number; username: string };
  parent_id: number | null;
  created_at: string;
}

export default function CommentSection({ assetId }: { assetId: number }) {
  const { isAuthenticated, user } = useAuth();
  const [comments, setComments] = useState<CommentData[]>([]);
  const [newComment, setNewComment] = useState('');
  const [replyTo, setReplyTo] = useState<number | null>(null);
  const [replyContent, setReplyContent] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchComments();
  }, [assetId]);

  const fetchComments = async () => {
    try {
      const res = await api.get(`/comments/asset/${assetId}`);
      setComments(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    setLoading(true);
    try {
      await api.post('/comments', { content: newComment, asset_id: assetId });
      setNewComment('');
      fetchComments();
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleReply = async (parentId: number) => {
    if (!replyContent.trim()) return;
    setLoading(true);
    try {
      await api.post('/comments', { content: replyContent, asset_id: assetId, parent_id: parentId });
      setReplyContent('');
      setReplyTo(null);
      fetchComments();
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (commentId: number) => {
    if (!confirm('确定删除此评论？')) return;
    try {
      await api.delete(`/comments/${commentId}`);
      fetchComments();
    } catch (err) {
      console.error(err);
    }
  };

  const topLevel = comments.filter(c => !c.parent_id);
  const replies = (parentId: number) => comments.filter(c => c.parent_id === parentId);

  const formatTime = (dt: string) => {
    const d = new Date(dt);
    const now = new Date();
    const diff = (now.getTime() - d.getTime()) / 1000;
    if (diff < 60) return '刚刚';
    if (diff < 3600) return `${Math.floor(diff / 60)} 分钟前`;
    if (diff < 86400) return `${Math.floor(diff / 3600)} 小时前`;
    if (diff < 2592000) return `${Math.floor(diff / 86400)} 天前`;
    return d.toLocaleDateString();
  };

  return (
    <div className="comment-section">
      <h3 className="comment-title">评论 ({comments.length})</h3>

      {isAuthenticated && (
        <form onSubmit={handleSubmit} className="comment-form">
          <textarea
            placeholder="写下你的评论..."
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            className="comment-input"
            rows={3}
          />
          <button type="submit" disabled={loading || !newComment.trim()} className="comment-submit">
            {loading ? '发送中...' : '发表评论'}
          </button>
        </form>
      )}

      <div className="comments-list">
        {topLevel.map(comment => (
          <div key={comment.id} className="comment-item">
            <div className="comment-header">
              <div className="comment-avatar">{comment.user.username.charAt(0).toUpperCase()}</div>
              <span className="comment-author">{comment.user.username}</span>
              <span className="comment-time">{formatTime(comment.created_at)}</span>
            </div>
            <p className="comment-content">{comment.content}</p>
            <div className="comment-actions">
              {isAuthenticated && (
                <button onClick={() => setReplyTo(replyTo === comment.id ? null : comment.id)} className="action-btn">
                  回复
                </button>
              )}
              {(user?.id === comment.user.id || user?.role === 'admin') && (
                <button onClick={() => handleDelete(comment.id)} className="action-btn delete-btn">删除</button>
              )}
            </div>

            {replyTo === comment.id && (
              <div className="reply-form">
                <input
                  type="text"
                  placeholder={`回复 @${comment.user.username}...`}
                  value={replyContent}
                  onChange={(e) => setReplyContent(e.target.value)}
                  className="reply-input"
                />
                <button onClick={() => handleReply(comment.id)} disabled={loading} className="reply-submit">回复</button>
              </div>
            )}

            {replies(comment.id).map(reply => (
              <div key={reply.id} className="comment-reply">
                <div className="comment-header">
                  <div className="comment-avatar small">{reply.user.username.charAt(0).toUpperCase()}</div>
                  <span className="comment-author">{reply.user.username}</span>
                  <span className="comment-time">{formatTime(reply.created_at)}</span>
                </div>
                <p className="comment-content">{reply.content}</p>
                {(user?.id === reply.user.id || user?.role === 'admin') && (
                  <button onClick={() => handleDelete(reply.id)} className="action-btn delete-btn">删除</button>
                )}
              </div>
            ))}
          </div>
        ))}
        {comments.length === 0 && <p className="no-comments">暂无评论，来写第一条吧！</p>}
      </div>
    </div>
  );
}
