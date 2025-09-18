import axios from "axios";
import { useEffect, useMemo, useState } from "react";
import Button from "react-bootstrap/Button";
import Form from "react-bootstrap/Form";
import Modal from "react-bootstrap/Modal";
import Table from "react-bootstrap/Table";
import { API_BASE_URL } from "../apis";

interface Post {
  id: number;
  title: string;
  image: string;
  date: string;
  status: boolean;
  content: string;
}

export default function ListPost() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  const [showBlock, setShowBlock] = useState(false);
  const [targetPost, setTargetPost] = useState<Post | null>(null);

  const [showAlert, setShowAlert] = useState(false);
  const [alertMsg, setAlertMsg] = useState("");

  const [searchTerm, setSearchTerm] = useState("");
  const [searching, setSearching] = useState(false);

  const todayStr = useMemo(() => new Date().toLocaleDateString("vi-VN"), []);

  const [formPost, setFormPost] = useState({
    title: "",
    image: "",
    date: todayStr,
    status: false,
    content: "",
  });

  async function getAllPost() {
    try {
      const res = await axios.get(API_BASE_URL);
      setPosts(res.data as Post[]);
    } catch (e) {
      console.log(e);
    }
  }
  useEffect(() => {
    getAllPost();
  }, []);

  const openCreate = () => {
    setIsEditing(false);
    setEditingId(null);
    setFormPost({
      title: "",
      image: "",
      date: todayStr,
      status: false,
      content: "",
    });
    setShowForm(true);
  };

  const addPost = async () => {
    if (
      !formPost.title.trim() ||
      !formPost.image.trim() ||
      !formPost.content.trim()
    ) {
      setAlertMsg("Tên bài viết, hình ảnh và nội dung không được để trống");
      setShowAlert(true);
      return;
    }
    const dup = posts.some(
      (p) =>
        p.title.trim().toLowerCase() === formPost.title.trim().toLowerCase()
    );
    if (dup) {
      setAlertMsg("Tên bài viết không được phép trùng");
      setShowAlert(true);
      return;
    }

    try {
      await axios.post(API_BASE_URL, formPost);
      await getAllPost();
      setShowForm(false);
    } catch (e) {
      console.log(e);
    }
  };

  const openEdit = (post: Post) => {
    setIsEditing(true);
    setEditingId(post.id);
    setFormPost({
      title: post.title,
      image: post.image,
      date: post.date,
      status: post.status,
      content: post.content,
    });
    setShowForm(true);
  };

 const updatePost = async () => {
  if (editingId == null) return;

  if (
    !formPost.title.trim() ||
    !formPost.image.trim() ||
    !formPost.content.trim()
  ) {
    setAlertMsg("Tên bài viết, hình ảnh và nội dung không được để trống");
    setShowAlert(true);
    return;
  }

  const dup = posts.some(
    (p) =>
      p.id !== editingId &&
      p.title.trim().toLowerCase() === formPost.title.trim().toLowerCase()
  );
  if (dup) {
    setAlertMsg("Tên bài viết không được phép trùng");
    setShowAlert(true);
    return;
  }

  try {
    const oldPost = posts.find((p) => p.id === editingId);
    if (!oldPost) return;

    const updatedPost = {
      ...oldPost,
      title: formPost.title,
      image: formPost.image,
      content: formPost.content,
    };

    await axios.put(`${API_BASE_URL}/${editingId}`, updatedPost);

    await getAllPost();

    setShowForm(false);
    setIsEditing(false);
    setEditingId(null);
  } catch (e) {
    console.log(e);
  }
};


  const deletePost = async (id: number) => {
    if (!confirm("Bạn có chắc chắn muốn xóa bài viết này không?")) return;
    try {
      await axios.delete(`${API_BASE_URL}/${id}`);
      setPosts((prev) => prev.filter((p) => p.id !== id));
    } catch (e) {
      console.log(e);
    }
  };

  const openBlockModal = (post: Post) => {
    setTargetPost(post);
    setShowBlock(true);
  };
  const confirmBlock = async () => {
    if (!targetPost) return;
    try {
      const newStatus = !targetPost.status;
      await axios.patch(`${API_BASE_URL}/${targetPost.id}`, {
        status: newStatus,
      });
      setPosts((prev) =>
        prev.map((p) =>
          p.id === targetPost.id ? { ...p, status: newStatus } : p
        )
      );
      setShowBlock(false);
      setTargetPost(null);
    } catch (e) {
      console.log(e);
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormPost({ ...formPost, [name]: value });
  };

  const searchPosts = async (term: string) => {
    try {
      setSearching(true);
      const url = term.trim()
        ? `${API_BASE_URL}?title_like=${encodeURIComponent(term.trim())}`
        : API_BASE_URL;
      const res = await axios.get(url);
      setPosts(res.data as Post[]);
    } catch (e) {
      console.log(e);
    } finally {
      setSearching(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(() => {
      searchPosts(searchTerm);
    }, 400);
    return () => clearTimeout(t);
  }, [searchTerm]);

  return (
    <div className="container py-3">
      <div className="d-flex gap-2 align-items-center mb-3">
        <input
          className="form-control"
          style={{ maxWidth: "220px" }}
          placeholder="Nhập từ khóa..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
        <Form.Select style={{ maxWidth: "160px" }}>
          <option>Lọc bài viết</option>
          <option value="published">Đã xuất bản</option>
          <option value="unpublished">Chưa xuất bản</option>
        </Form.Select>
        <Button className="ms-auto" variant="primary" onClick={openCreate}>
          Thêm mới bài viết
        </Button>
      </div>

      <Table className="align-middle" striped hover bordered>
        <thead className="table-light">
          <tr>
            <th style={{ width: 60 }}>STT</th>
            <th style={{ minWidth: 260, width: "30%" }}>Tiêu đề</th>
            <th style={{ width: 120 }}>Hình ảnh</th>
            <th style={{ width: 120 }}>Ngày viết</th>
            <th style={{ width: 150 }}>Trạng thái</th>
            <th style={{ width: 220 }}>Chức năng</th>
          </tr>
        </thead>
        <tbody>
          {searching ? (
            <tr>
              <td colSpan={6} className="text-center text-secondary">
                Đang tìm kiếm…
              </td>
            </tr>
          ) : posts.length === 0 ? (
            <tr>
              <td colSpan={6} className="text-center">
                Không có kết quả tìm kiếm
              </td>
            </tr>
          ) : (
            posts.map((post, index) => (
              <tr key={post.id ?? index}>
                <td style={{ width: 60 }}>{index + 1}</td>
                <td
                  className="fw-medium text-truncate"
                  style={{ minWidth: 260, maxWidth: 420 }}
                >
                  {post.title}
                </td>
                <td style={{ width: 120 }} className="text-center">
                  {post.image ? (
                    <img
                      src={post.image}
                      alt={post.title}
                      className="rounded-circle border "
                      style={{ width: 44, height: 44, objectFit: "cover" }}
                    />
                  ) : (
                    <span className="text-secondary">—</span>
                  )}
                </td>
                <td style={{ width: 120 }}>{post.date}</td>
                <td style={{ width: 150 }}>
                  {post.status ? (
                    <span className="px-2 py-1 rounded-2 border bg-success-subtle text-success-emphasis border-success">
                      Đã xuất bản
                    </span>
                  ) : (
                    <span className="px-2 py-1 rounded-2 border bg-warning-subtle text-warning-emphasis border-warning">
                      Ngừng xuất bản
                    </span>
                  )}
                </td>
                <td style={{ width: 220 }}>
                  <div
                    className="d-flex justify-content-between"
                    style={{ width: 220 }}
                  >
                    <button
                      type="button"
                      className="btn rounded-2 border bg-warning-subtle text-warning-emphasis border-warning px-3 py-1"
                      onClick={() => openBlockModal(post)}
                    >
                      {post.status ? "Chặn" : "Bỏ chặn"}
                    </button>
                    <button
                      type="button"
                      className="btn rounded-2 border bg-secondary-subtle text-secondary-emphasis border-secondary px-3 py-1"
                      onClick={() => openEdit(post)}
                    >
                      Sửa
                    </button>
                    <button
                      type="button"
                      className="btn rounded-2 border bg-danger-subtle text-danger-emphasis border-danger px-3 py-1"
                      onClick={() => deletePost(post.id)}
                    >
                      Xóa
                    </button>
                  </div>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </Table>
      <Modal show={showForm} onHide={() => setShowForm(false)}>
        <Modal.Header closeButton>
          <Modal.Title>
            {isEditing ? "Cập nhật bài viết" : "Thêm mới bài viết"}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form>
            <Form.Group className="mb-3">
              <Form.Label>Tên bài viết</Form.Label>
              <Form.Control
                type="text"
                name="title"
                value={formPost.title}
                onChange={handleChange}
              />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Ảnh bài viết (URL)</Form.Label>
              <Form.Control
                type="text"
                name="image"
                value={formPost.image}
                onChange={handleChange}
              />
            </Form.Group>
            <Form.Group>
              <Form.Label>Nội dung bài viết</Form.Label>
              <Form.Control
                as="textarea"
                rows={3}
                name="content"
                value={formPost.content}
                onChange={handleChange}
              />
            </Form.Group>
          </Form>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="light" onClick={() => setShowForm(false)}>
            Hủy
          </Button>
          {isEditing ? (
            <Button variant="primary" onClick={updatePost}>
              Cập nhật
            </Button>
          ) : (
            <>
              <Button
                variant="secondary"
                onClick={() => {
                  if (
                    confirm("Bạn có chắc chắn muốn xóa hết dữ liệu trong form?")
                  ) {
                    setFormPost({
                      title: "",
                      image: "",
                      date: todayStr,
                      status: false,
                      content: "",
                    });
                  }
                }}
              >
                Làm mới
              </Button>
              <Button variant="primary" onClick={addPost}>
                Xuất bản
              </Button>
            </>
          )}
        </Modal.Footer>
      </Modal>

      <Modal show={showBlock} onHide={() => setShowBlock(false)}>
        <Modal.Header closeButton>
          <Modal.Title>Xác nhận</Modal.Title>
        </Modal.Header>
        <Modal.Body className="d-flex gap-2">
          <div className="pt-1">
            {targetPost?.status
              ? "Bạn có chắc chắn muốn ngừng xuất bản bài viết?"
              : "Bạn có chắc chắn muốn bỏ chặn và xuất bản bài viết?"}
          </div>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="light" onClick={() => setShowBlock(false)}>
            Hủy
          </Button>
          <Button variant="primary" onClick={confirmBlock}>
            Xác nhận
          </Button>
        </Modal.Footer>
      </Modal>

      <Modal show={showAlert} onHide={() => setShowAlert(false)}>
        <Modal.Header closeButton>
          <Modal.Title>Cảnh báo</Modal.Title>
        </Modal.Header>
        <Modal.Body className="d-flex gap-2">
          <div>{alertMsg}</div>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="light" onClick={() => setShowAlert(false)}>
            Hủy
          </Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
}
