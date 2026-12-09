import { useCallback, useEffect, useState } from 'react';
import { Button, Input, Popconfirm, Rate, Select, Space, Table, Tag, Typography, message } from 'antd';
import { DeleteOutlined, EyeInvisibleOutlined, EyeOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import type { ReviewAdmin, ReviewFilters } from '../types';
import { deleteBookReview, getBookReviews, setBookReviewHidden } from '../api';

const { Title, Paragraph, Text } = Typography;

const PER_PAGE = 20;

export default function Reviews() {
  const [reviews, setReviews] = useState<ReviewAdmin[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ReviewFilters>({ page: 1, per_page: PER_PAGE });
  const [searchText, setSearchText] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getBookReviews(filters);
      setReviews(res.reviews);
      setTotal(res.total);
    } catch (e: any) {
      message.error(e?.message || 'Failed to load reviews');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    load();
  }, [load]);

  const change = (patch: Partial<ReviewFilters>) => setFilters((f) => ({ ...f, ...patch, page: 1 }));

  const toggleHidden = async (r: ReviewAdmin) => {
    try {
      await setBookReviewHidden(r.id, !r.is_hidden);
      message.success(r.is_hidden ? 'Review is shown in the app again' : 'Review hidden from the app');
      load();
    } catch (e: any) {
      message.error(e?.message || 'Failed to update');
    }
  };

  const remove = async (r: ReviewAdmin) => {
    try {
      await deleteBookReview(r.id);
      message.success('Review deleted');
      load();
    } catch (e: any) {
      message.error(e?.message || 'Failed to delete');
    }
  };

  const columns = [
    {
      title: 'Date',
      dataIndex: 'created_at',
      key: 'created_at',
      width: 130,
      render: (v: string) => dayjs(v).format('DD MMM YYYY'),
    },
    { title: 'Book', dataIndex: 'book_title', key: 'book_title', width: 200, render: (v?: string) => v || '-' },
    {
      title: 'Listener',
      key: 'user',
      width: 270,
      render: (_: unknown, r: ReviewAdmin) => (
        <div>
          <div>{r.user_name || '-'}</div>
          <Text type="secondary">{r.user_email}</Text>
        </div>
      ),
    },
    {
      title: 'Rating',
      dataIndex: 'rating',
      key: 'rating',
      width: 150,
      render: (v: number) => <Rate disabled value={v} style={{ fontSize: 14 }} />,
    },
    {
      title: 'Review',
      dataIndex: 'text',
      key: 'text',
      render: (v?: string | null) => v || <Text type="secondary">(rating only)</Text>,
    },
    {
      title: 'Status',
      dataIndex: 'is_hidden',
      key: 'is_hidden',
      width: 90,
      render: (v: boolean) => (v ? <Tag color="red">Hidden</Tag> : <Tag color="green">Shown</Tag>),
    },
    {
      title: '',
      key: 'actions',
      width: 110,
      render: (_: unknown, r: ReviewAdmin) => (
        <Space>
          <Button
            type="text"
            title={r.is_hidden ? 'Show in app' : 'Hide from app'}
            icon={r.is_hidden ? <EyeOutlined /> : <EyeInvisibleOutlined />}
            onClick={() => toggleHidden(r)}
          />
          <Popconfirm
            title="Delete this review permanently?"
            description="The listener can write a new one. To only remove it from the app, hide it instead."
            okText="Delete"
            okButtonProps={{ danger: true }}
            onConfirm={() => remove(r)}
          >
            <Button type="text" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <Title level={3} style={{ marginTop: 0 }}>Reviews</Title>
      <Paragraph type="secondary">
        What listeners wrote about books. A hidden review disappears from the app and from the book's average rating;
        you can show it again any time.
      </Paragraph>
      <Space wrap style={{ marginBottom: 16 }}>
        <Input.Search
          allowClear
          placeholder="Search text, book or listener"
          style={{ width: 280 }}
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          onSearch={(v) => change({ search: v.trim() || undefined })}
        />
        <Select
          allowClear
          placeholder="Status"
          style={{ width: 130 }}
          options={[{ value: false, label: 'Shown' }, { value: true, label: 'Hidden' }]}
          onChange={(v) => change({ hidden: v })}
        />
        <Select
          allowClear
          placeholder="Rating"
          style={{ width: 120 }}
          options={[5, 4, 3, 2, 1].map((n) => ({ value: n, label: `${n} star${n > 1 ? 's' : ''}` }))}
          onChange={(v) => change({ rating: v })}
        />
        <Select
          allowClear
          placeholder="Written text"
          style={{ width: 150 }}
          options={[{ value: true, label: 'With text' }, { value: false, label: 'Rating only' }]}
          onChange={(v) => change({ has_text: v })}
        />
      </Space>
      <Table
        rowKey="id"
        loading={loading}
        columns={columns}
        dataSource={reviews}
        pagination={{
          current: filters.page,
          pageSize: PER_PAGE,
          total,
          showSizeChanger: false,
          onChange: (page) => setFilters((f) => ({ ...f, page })),
        }}
      />
    </div>
  );
}
