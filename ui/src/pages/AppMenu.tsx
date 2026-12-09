import { useEffect, useState } from 'react';
import {
  Alert,
  Button,
  Drawer,
  Form,
  Input,
  InputNumber,
  Popconfirm,
  Select,
  Space,
  Switch,
  Table,
  Tag,
  Typography,
  message,
} from 'antd';
import { DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons';
import type { MenuItem, MenuItemInput, MenuItemType } from '../types';
import { createMenuItem, deleteMenuItem, getMenuItems, updateMenuItem } from '../api';

const { Title, Paragraph, Text } = Typography;

// Built-in app screens a row may open (the server accepts only these).
const SCREENS = [
  { value: 'subscription', label: 'Subscription (shown only when payments are on)' },
  { value: 'purchase_history', label: 'Purchase history' },
  { value: 'notifications', label: 'Notifications' },
  { value: 'support', label: 'Support' },
  { value: 'settings', label: 'Settings' },
];

// Icon names the app knows how to draw.
const ICONS = [
  'info', 'shield', 'file-text', 'cookie', 'copyright', 'help-circle',
  'mail', 'phone', 'star', 'book-open', 'credit-card', 'bell',
].map((v) => ({ value: v, label: v }));

const TYPE_LABEL: Record<MenuItemType, string> = {
  page: 'Website page',
  screen: 'App screen',
  external: 'External link',
};

const EMPTY: MenuItemInput = {
  group: 'help',
  title_en: '',
  title_mr: '',
  icon: 'info',
  type: 'page',
  target: '',
  sort_order: 0,
  is_visible: true,
};

function TargetField({ type }: { type: MenuItemType }) {
  if (type === 'screen') {
    return (
      <Form.Item name="target" label="Screen" rules={[{ required: true, message: 'Choose a screen' }]}>
        <Select options={SCREENS} placeholder="Choose a screen" />
      </Form.Item>
    );
  }
  if (type === 'external') {
    return (
      <Form.Item
        name="target"
        label="Link"
        extra="Must start with https://. Opens outside the app."
        rules={[{ required: true, message: 'Enter the link' }]}
      >
        <Input placeholder="https://example.com/help" />
      </Form.Item>
    );
  }
  return (
    <Form.Item
      name="target"
      label="Page slug"
      extra="Opens shrota.in/in-app/<slug> inside the app. The page itself must exist on the website; a new page needs a website deploy."
      normalize={(v: string) => (v || '').toLowerCase().replace(/[^a-z0-9-]/g, '')}
      rules={[{ required: true, message: 'Enter the page slug' }]}
    >
      <Input addonBefore="/in-app/" placeholder="faq" maxLength={100} />
    </Form.Item>
  );
}

export default function AppMenu() {
  const [items, setItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<MenuItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [form] = Form.useForm<MenuItemInput>();
  const type: MenuItemType = Form.useWatch('type', form) || 'page';

  const load = async () => {
    setLoading(true);
    try {
      setItems(await getMenuItems());
    } catch (e: any) {
      message.error(e?.message || 'Failed to load the menu');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openForm = (item: MenuItem | null) => {
    setEditing(item);
    form.resetFields();
    form.setFieldsValue(item ? { ...item, title_mr: item.title_mr || '' } : { ...EMPTY, sort_order: (items.length + 1) * 10 });
    setOpen(true);
  };

  const save = async () => {
    const values = await form.validateFields();
    setSaving(true);
    try {
      const body: MenuItemInput = { ...EMPTY, ...values, title_mr: values.title_mr?.trim() || null };
      if (editing) await updateMenuItem(editing.id, body);
      else await createMenuItem(body);
      message.success(editing ? 'Menu item updated' : 'Menu item added');
      setOpen(false);
      load();
    } catch (e: any) {
      message.error(e?.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const toggle = async (item: MenuItem, is_visible: boolean) => {
    try {
      const { id, ...rest } = item;
      await updateMenuItem(id, { ...rest, is_visible });
      load();
    } catch (e: any) {
      message.error(e?.message || 'Failed to update');
    }
  };

  const remove = async (item: MenuItem) => {
    try {
      await deleteMenuItem(item.id);
      message.success('Menu item deleted');
      load();
    } catch (e: any) {
      message.error(e?.message || 'Failed to delete');
    }
  };

  const columns = [
    { title: 'Order', dataIndex: 'sort_order', key: 'sort_order', width: 80 },
    {
      title: 'Title',
      key: 'title',
      render: (_: unknown, i: MenuItem) => (
        <div>
          <div>{i.title_en}</div>
          <Text type="secondary">{i.title_mr || 'no Marathi title (English is shown)'}</Text>
        </div>
      ),
    },
    { title: 'Opens', dataIndex: 'type', key: 'type', width: 130, render: (t: MenuItemType) => <Tag>{TYPE_LABEL[t]}</Tag> },
    { title: 'Target', dataIndex: 'target', key: 'target', ellipsis: true },
    { title: 'Icon', dataIndex: 'icon', key: 'icon', width: 110 },
    {
      title: 'Shown in app',
      dataIndex: 'is_visible',
      key: 'is_visible',
      width: 120,
      render: (v: boolean, i: MenuItem) => <Switch checked={v} onChange={(c) => toggle(i, c)} />,
    },
    {
      title: '',
      key: 'actions',
      width: 100,
      render: (_: unknown, i: MenuItem) => (
        <Space>
          <Button type="text" icon={<EditOutlined />} onClick={() => openForm(i)} />
          <Popconfirm title="Delete this menu item?" okText="Delete" okButtonProps={{ danger: true }} onConfirm={() => remove(i)}>
            <Button type="text" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <Title level={3} style={{ margin: 0 }}>App Menu</Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => openForm(null)}>
          Add menu item
        </Button>
      </div>
      <Paragraph type="secondary">
        The Help &amp; Information rows in the app's Profile. Changes show in the app the next time it opens the menu,
        with no app release. Rows sort by Order (lowest first).
      </Paragraph>
      <Table rowKey="id" loading={loading} columns={columns} dataSource={items} pagination={false} />

      <Drawer
        title={editing ? 'Edit menu item' : 'Add menu item'}
        open={open}
        onClose={() => setOpen(false)}
        width={440}
        extra={
          <Button type="primary" loading={saving} onClick={save}>
            Save
          </Button>
        }
      >
        <Form form={form} layout="vertical" initialValues={EMPTY}>
          <Form.Item name="title_en" label="Title (English)" rules={[{ required: true, message: 'Enter a title' }]}>
            <Input maxLength={80} />
          </Form.Item>
          <Form.Item name="title_mr" label="Title (Marathi)" extra="Leave blank to show the English title.">
            <Input maxLength={80} />
          </Form.Item>
          <Form.Item name="type" label="Opens">
            <Select
              options={(Object.keys(TYPE_LABEL) as MenuItemType[]).map((v) => ({ value: v, label: TYPE_LABEL[v] }))}
              onChange={() => form.setFieldValue('target', '')}
            />
          </Form.Item>
          <TargetField type={type} />
          <Form.Item name="icon" label="Icon">
            <Select options={ICONS} />
          </Form.Item>
          <Form.Item name="sort_order" label="Order" extra="Lowest number is shown first.">
            <InputNumber style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="is_visible" label="Shown in app" valuePropName="checked">
            <Switch />
          </Form.Item>
          <Form.Item name="group" hidden>
            <Input />
          </Form.Item>
          {type === 'screen' && (
            <Alert type="info" showIcon message="Built-in screens only appear in app versions that include them." />
          )}
        </Form>
      </Drawer>
    </div>
  );
}
