import {
  Admin,
  Resource,
  InfiniteList,
  Datagrid,
  TextField,
  NumberField,
  SelectField,
  Edit,
  SimpleForm,
  SelectInput,
  fetchUtils,
  Create,
  BooleanField,
  BooleanInput,
  TextInput,
  useInput,
  useGetList,
  NumberInput,
  FunctionField,
  Labeled,
} from 'react-admin';
import { useAuth } from '../context/AuthContext';
import { Navigate } from 'react-router-dom';
import './AdminPage.css';
import * as LucideIcons from 'lucide-react';
import { HelpCircle } from 'lucide-react';
import { getAuth } from 'firebase/auth';

import { formatDateTime, formatTime } from '../utils/format';

const httpClient = async (url, options = {}) => {
  const auth = getAuth();
  const token = auth.currentUser ? await auth.currentUser.getIdToken() : null;
  const headers = {
    Accept: 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };
  return fetchUtils.fetchJson(url, { ...options, headers });
};

const apiUrl = '/api';
const cursorCache = new Map();

const dataProvider = {
  getList: async (resource, params) => {
    const { page, perPage } = params.pagination;
    const { field, order } = params.sort;
    const filter = params.filter || {};
    const cacheKey = `${resource}_${field}_${order}_${JSON.stringify(filter)}_${perPage}`;
    if (!cursorCache.has(cacheKey)) cursorCache.set(cacheKey, []);
    const cursors = cursorCache.get(cacheKey);

    let cursor = null;
    if (page > 1 && cursors[page - 2]) cursor = cursors[page - 2];

    const query = {
      perPage,
      sortBy: field,
      sortDir: order.toLowerCase(),
      ...(cursor ? { cursor: JSON.stringify(cursor) } : {}),
    };

    const url = `${apiUrl}/${resource}?${new URLSearchParams(query)}`;
    const response = await httpClient(url);
    const data = response.json.data;

    if (data.length > 0) {
      const lastDoc = data[data.length - 1];
      cursors[page - 1] = { id: lastDoc.id };
    }

    return { data: data, pageInfo: response.json.pageInfo };
  },
  getOne: async (resource, params) => {
    const { json } = await httpClient(`${apiUrl}/${resource}/${params.id}`);
    return { data: json };
  },
  update: async (resource, params) => {
    const { json } = await httpClient(`${apiUrl}/${resource}/${params.id}`, {
      method: 'PUT',
      body: JSON.stringify(params.data),
    });
    return { data: json };
  },
  create: async (resource, params) => {
    const { json } = await httpClient(`${apiUrl}/${resource}`, {
      method: 'POST',
      body: JSON.stringify(params.data),
    });
    return { data: json };
  },
  delete: async (resource, params) => {
    const { json } = await httpClient(`${apiUrl}/${resource}/${params.id}`, {
      method: 'DELETE',
    });
    return { data: json };
  },
};

const OrderList = () => (
  <InfiniteList sort={{ field: 'createdAt', order: 'DESC' }}>
    <Datagrid rowClick="edit">
      <TextField source="id" label="№" />
      <TextField source="user_name" label="Клиент" />
      <NumberField
        source="total"
        label="Сумма"
        options={{ style: 'currency', currency: 'RUB' }}
      />
      <FunctionField
        label="Дата"
        render={(record) => formatDateTime(record.createdAt)}
      />
      <SelectField
        source="status"
        label="Статус"
        choices={[
          { id: 'new', name: 'Новый' },
          { id: 'accepted', name: 'Принят' },
          { id: 'cooking', name: 'Готовится' },
          { id: 'delivering', name: 'Доставляется' },
          { id: 'done', name: 'Выполнен' },
          { id: 'cancelled', name: 'Отменён' },
        ]}
      />
    </Datagrid>
  </InfiniteList>
);

const OrderEdit = () => (
  <Edit>
    <SimpleForm>
      <TextField source="id" label="№" disabled />
      <TextField source="user_name" label="Клиент" disabled />
      <SelectInput
        source="status"
        label="Статус"
        choices={[
          { id: 'new', name: 'Новый' },
          { id: 'accepted', name: 'Принят' },
          { id: 'cooking', name: 'Готовится' },
          { id: 'delivering', name: 'Доставляется' },
          { id: 'done', name: 'Выполнен' },
          { id: 'cancelled', name: 'Отменён' },
        ]}
      />
    </SimpleForm>
  </Edit>
);

const IconInput = (props) => {
  const { field } = useInput(props);
  const iconName = field.value;
  const formattedName = iconName
    ? iconName
        .split('-')
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join('')
    : '';
  const IconComponent = LucideIcons[formattedName] || HelpCircle;
  const isValid = !!LucideIcons[formattedName];

  const validateIcon = (value) => {
    if (!value) return undefined;
    const formatted = value
      .split('-')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join('');
    if (!LucideIcons[formatted]) return 'Такой иконки нет в библиотеке Lucide';
    return undefined;
  };

  return (
    <div className="flex items-start gap-4 w-full mb-4">
      <div className="flex-1">
        <TextInput
          {...props}
          fullWidth
          validate={validateIcon}
          helperText={
            iconName && !isValid
              ? 'Такой иконки нет в Lucide'
              : 'Например: bread, coffee, cake'
          }
        />
      </div>
      {iconName && (
        <div
          className={`flex items-center justify-center w-14 h-14 mt-1 rounded-lg border-2 shrink-0 ${isValid ? 'border-primary bg-primary-light text-primary' : 'border-[#c0392b] bg-[#fdecea] text-[#c0392b]'}`}
        >
          <IconComponent size={28} />
        </div>
      )}
    </div>
  );
};

const CategoryList = () => (
  <InfiniteList sort={{ field: 'sort_order', order: 'ASC' }}>
    <Datagrid rowClick="edit">
      <TextField source="id" label="ID" />
      <TextField source="name" label="Название" />
      <TextField source="icon" label="Иконка (Lucide)" />
      <BooleanField source="is_active" label="Активна" />
    </Datagrid>
  </InfiniteList>
);

const CategoryEdit = () => (
  <Edit>
    <SimpleForm>
      <TextInput source="name" label="Название" fullWidth />
      <IconInput source="icon" label="Иконка (Lucide)" />
      <BooleanInput source="is_active" label="Категория активна" />
    </SimpleForm>
  </Edit>
);

const CategoryCreate = () => (
  <Create>
    <SimpleForm>
      <TextInput source="name" label="Название" fullWidth />
      <IconInput source="icon" label="Иконка (Lucide)" />
      <BooleanInput
        source="is_active"
        label="Категория активна"
        defaultValue={true}
      />
    </SimpleForm>
  </Create>
);

const CategorySelectInput = (props) => {
  const { data: categories, isLoading } = useGetList('admin/categories', {
    pagination: { page: 1, perPage: 100 },
  });
  if (isLoading) return <span>Загрузка категорий...</span>;
  const choices = categories.map((cat) => ({ id: cat.id, name: cat.name }));
  return <SelectInput {...props} choices={choices} emptyText="Без категории" />;
};

const ProductList = () => (
  <InfiniteList sort={{ field: 'sort_order', order: 'ASC' }}>
    <Datagrid rowClick="edit">
      <TextField source="id" label="ID" />
      <TextField source="name" label="Название" />
      <NumberField
        source="price"
        label="Цена"
        options={{ style: 'currency', currency: 'RUB' }}
      />
      <TextField source="category_name" label="Категория" />
      <BooleanField source="is_active" label="Активен" />
    </Datagrid>
  </InfiniteList>
);

const ProductEdit = () => (
  <Edit>
    <SimpleForm>
      <TextInput source="name" label="Название" fullWidth />
      <NumberInput source="price" label="Цена" />
      <CategorySelectInput source="id_category" label="Категория" />
      <TextInput source="description" label="Описание" multiline fullWidth />
      <TextInput source="icon" label="Путь к картинке" fullWidth />
      <BooleanInput source="is_active" label="Товар активен" />
    </SimpleForm>
  </Edit>
);

const ProductCreate = () => (
  <Create>
    <SimpleForm>
      <TextInput source="name" label="Название" fullWidth />
      <NumberInput source="price" label="Цена" />
      <CategorySelectInput source="id_category" label="Категория" />
      <TextInput source="description" label="Описание" multiline fullWidth />
      <TextInput source="icon" label="Путь к картинке" fullWidth />
      <BooleanInput
        source="is_active"
        label="Товар активен"
        defaultValue={true}
      />
    </SimpleForm>
  </Create>
);

const BakeryList = () => (
  <InfiniteList sort={{ field: 'sort_order', order: 'ASC' }}>
    <Datagrid rowClick="edit">
      <TextField source="id" label="ID" />
      <TextField source="name" label="Название" />
      <TextField source="address" label="Адрес" />
      <TextField source="phone" label="Телефон" />
      <BooleanField source="is_active" label="Активна" />
    </Datagrid>
  </InfiniteList>
);

const BakeryEdit = () => (
  <Edit>
    <SimpleForm>
      <TextInput source="name" label="Название" fullWidth />
      <TextInput source="address" label="Адрес" fullWidth />
      <TextInput source="phone" label="Телефон" fullWidth />
      <TextInput source="work_hours" label="Часы работы" fullWidth />
      <NumberInput
        source="latitude"
        label="Широта (latitude)"
        step={0.000001}
      />
      <NumberInput
        source="longitude"
        label="Долгота (longitude)"
        step={0.000001}
      />
      <TextInput source="photo" label="Путь к фото" fullWidth />
      <BooleanInput source="is_active" label="Пекарня активна" />
    </SimpleForm>
  </Edit>
);

const BakeryCreate = () => (
  <Create>
    <SimpleForm>
      <TextInput source="name" label="Название" fullWidth />
      <TextInput source="address" label="Адрес" fullWidth />
      <TextInput source="phone" label="Телефон" fullWidth />
      <TextInput source="work_hours" label="Часы работы" fullWidth />
      <NumberInput
        source="latitude"
        label="Широта (latitude)"
        step={0.000001}
      />
      <NumberInput
        source="longitude"
        label="Долгота (longitude)"
        step={0.000001}
      />
      <TextInput source="photo" label="Путь к фото" fullWidth />
      <BooleanInput
        source="is_active"
        label="Пекарня активна"
        defaultValue={true}
      />
    </SimpleForm>
  </Create>
);

const UserList = () => (
  <InfiniteList sort={{ field: 'created_at', order: 'DESC' }}>
    <Datagrid rowClick="edit">
      <TextField source="id" label="ID" />
      <TextField source="name" label="Имя" />
      <TextField source="email" label="Email" />
      <BooleanField source="is_admin" label="Админ" />
      <BooleanField source="is_active" label="Активен" />
      <FunctionField
        label="Аватар"
        render={(record) =>
          record.avatarUrl ? (
            <img
              src={`${record.avatarUrl}?v=${record.avatarUpdatedAt || 0}`}
              alt={record.name}
              style={{
                width: 40,
                height: 40,
                borderRadius: '50%',
                objectFit: 'cover',
              }}
            />
          ) : (
            <span>—</span>
          )
        }
      />
    </Datagrid>
  </InfiniteList>
);

const AvatarField = ({ record }) =>
  record?.avatarUrl ? (
    <img
      src={`${record.avatarUrl}?v=${record.avatarUpdatedAt || Date.now()}`}
      alt=""
      style={{ width: 64, height: 64, borderRadius: '50%', objectFit: 'cover' }}
    />
  ) : (
    <span>—</span>
  );

const UserEdit = () => (
  <Edit
    transform={(data) => {
      const { removeAvatar, avatarUpdatedAt, avatarUrl, ...rest } = data;
      return { ...rest, removeAvatar: removeAvatar || false };
    }}
  >
    <SimpleForm>
      <TextInput source="email" label="Email" disabled fullWidth />
      <TextInput source="name" label="Имя" fullWidth />
      <BooleanInput source="is_admin" label="Права администратора" />
      <BooleanInput source="is_active" label="Аккаунт активен" />
      <Labeled label="Текущий аватар">
        <AvatarField />
      </Labeled>
      <BooleanInput
        source="removeAvatar"
        label="Удалить аватар"
        initialValue={false}
      />
    </SimpleForm>
  </Edit>
);

const ReviewList = () => (
  <InfiniteList sort={{ field: 'createdAt', order: 'DESC' }}>
    <Datagrid rowClick="edit">
      <TextField source="id" label="ID" />
      <TextField source="userName" label="Пользователь" />
      <TextField source="productName" label="Товар" />
      <NumberField source="rating" label="Оценка" />
      <TextField source="text" label="Текст" />
      <FunctionField
        label="Дата"
        render={(record) => formatDateTime(record.createdAt)}
      />
    </Datagrid>
  </InfiniteList>
);
function AdminPage() {
  const { user, loading } = useAuth();

  if (loading) return <p className="admin__loading">Загрузка.....</p>;

  if (!user || !user.is_admin) return <Navigate to="/" replace />;

  return (
    <>
      <meta name="robots" content="noindex" />
      <div className="admin-page">
        <Admin dataProvider={dataProvider} basename="/admin">
          <Resource name="admin/orders" list={OrderList} edit={OrderEdit} />
          <Resource
            name="admin/categories"
            list={CategoryList}
            edit={CategoryEdit}
            create={CategoryCreate}
          />
          <Resource name="admin/reviews" list={ReviewList} />
          <Resource
            name="admin/products"
            list={ProductList}
            edit={ProductEdit}
            create={ProductCreate}
          />
          <Resource
            name="admin/bakeries"
            list={BakeryList}
            edit={BakeryEdit}
            create={BakeryCreate}
          />
          <Resource name="admin/users" list={UserList} edit={UserEdit} />
        </Admin>
      </div>
    </>
  );
}

export default AdminPage;
