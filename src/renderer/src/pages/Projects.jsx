import { useState } from 'react'
import { Card, Row, Col, Button, Modal, Form, Input, Tag, Space, Empty, message } from 'antd'
import {
  PlusOutlined,
  FolderOutlined,
  FolderOpenOutlined,
  EditOutlined,
  DeleteOutlined,
  ExclamationCircleOutlined
} from '@ant-design/icons'
import PropTypes from 'prop-types'

// 项目管理页组件（第六课：补齐项目的新增 / 编辑 / 删除，并保留本地目录关联能力）
export default function Projects({
  projectList = [],
  onAddProject,
  onUpdateProject,
  onDeleteProject
}) {
  // 控制“新建 / 编辑项目”弹窗的显示与隐藏
  const [isModalOpen, setIsModalOpen] = useState(false)

  // 当前正在编辑的项目；为 null 时弹窗处于“新建”模式
  const [bianjiXiangmu, setBianjiXiangmu] = useState(null)

  // 二次确认删除：shanchuXiangmu 保存待删除对象，shanchuKai 单独控制弹窗显隐
  // 这样关闭动画播放期间文案不会突然变空
  const [shanchuXiangmu, setShanchuXiangmu] = useState(null)
  const [shanchuKai, setShanchuKai] = useState(false)

  // Ant Design 表单实例（用于手动重置与回填表单字段）
  const [form] = Form.useForm()

  // 1. 打开“新建项目”弹窗
  const handleOpenCreate = () => {
    console.log('-------', '打开新建项目弹窗')
    setBianjiXiangmu(null)
    form.resetFields()
    setIsModalOpen(true)
  }

  // 2. 打开“编辑项目”弹窗，并把已有数据回填进表单
  const handleOpenEdit = (xiangmu) => {
    console.log('-------', '打开编辑项目弹窗：', xiangmu.id)
    setBianjiXiangmu(xiangmu)
    form.setFieldsValue({
      name: xiangmu.name,
      course: xiangmu.course,
      // 占位文案不写进输入框，编辑时展示为空的占位提示更自然
      folderPath: xiangmu.folderPath === '待关联本地文件夹' ? '' : xiangmu.folderPath,
      description: xiangmu.description === '暂无简介描述' ? '' : xiangmu.description
    })
    setIsModalOpen(true)
  }

  // 3. 取消关闭弹窗
  const handleCloseModal = () => {
    setIsModalOpen(false)
    setBianjiXiangmu(null)
    form.resetFields()
  }

  // 4. 调用 Electron 原生窗口选择本地文件夹
  const handleXuanzeMulu = async () => {
    if (!window.api?.selectFolder) {
      message.warning('当前环境不支持原生文件夹选择')
      return
    }
    const xuanzhongLujing = await window.api.selectFolder()
    console.log('+++++++', '选择本地项目文件夹返回：', xuanzhongLujing)
    if (xuanzhongLujing) {
      form.setFieldsValue({ folderPath: xuanzhongLujing })
    }
  }

  // 5. 调用 Electron 在 Windows 资源管理器中打开项目目录
  const handleDakaiMulu = async (mubiaoLujing) => {
    console.log('*-*-*-*', '点击打开本地项目目录：', mubiaoLujing)
    if (!window.api?.openFolder) {
      message.warning('当前环境不支持打开本地目录')
      return
    }
    const jieguo = await window.api.openFolder(mubiaoLujing)
    if (!jieguo?.success) {
      message.warning(jieguo?.message || '打开目录失败，请检查文件夹路径是否存在')
    }
  }

  // 6. 点击“删除”按钮：先弹出二次确认，避免误删
  const handleOpenShanchu = (xiangmu) => {
    console.log('-------', '请求删除项目：', xiangmu.id)
    setShanchuXiangmu(xiangmu)
    setShanchuKai(true)
  }

  // 7. 二次确认后真正移除记录
  const handleQuerenShanchu = () => {
    const mubiaoXiangmu = shanchuXiangmu
    setShanchuKai(false)
    if (!mubiaoXiangmu) {
      return
    }
    console.log('=======', '确认移除项目：', mubiaoXiangmu.id)
    if (onDeleteProject) {
      onDeleteProject(mubiaoXiangmu.id)
    }
    message.success(`已移除项目「${mubiaoXiangmu.name}」`)
  }

  // 8. 表单校验通过后提交：编辑模式走更新，新建模式走新增
  const handleFormFinish = (values) => {
    console.log('-------', '提交项目表单数据：', values)

    const muluLujing = values.folderPath ? values.folderPath.trim() : ''
    // 两种模式共用的字段
    const gongyongZiduan = {
      name: values.name.trim(),
      course: values.course.trim(),
      description: values.description?.trim() || '暂无简介描述',
      folderPath: muluLujing || '待关联本地文件夹'
    }

    if (bianjiXiangmu) {
      // 编辑：保留 id、createdAt、tasks，只覆盖用户可编辑的字段
      if (onUpdateProject) {
        onUpdateProject({ ...bianjiXiangmu, ...gongyongZiduan })
      }
      message.success('项目信息已更新')
    } else {
      // 新建：组装新项目数据对象
      if (onAddProject) {
        onAddProject({
          id: `p_${Date.now()}`,
          ...gongyongZiduan,
          createdAt: new Date().toISOString().split('T')[0]
        })
      }
      message.success('项目创建成功')
    }

    // 关闭弹窗并清空输入框
    setIsModalOpen(false)
    setBianjiXiangmu(null)
    form.resetFields()
  }

  return (
    <div className="xiangmuguanli">
      {/* 1. 顶部操作栏 */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '20px'
        }}
      >
        <div>
          <h2 style={{ margin: 0 }}>我的教学项目</h2>
          <span style={{ color: '#8c8c8c', fontSize: '13px' }}>
            共管理 {projectList.length} 个进行中的实训项目
          </span>
        </div>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleOpenCreate}>
          新建项目
        </Button>
      </div>

      {/* 2. 项目卡片网格列表（无数据时展示友好空状态引导） */}
      {projectList.length === 0 ? (
        <Empty
          style={{ marginTop: 60 }}
          description="暂无教学实训项目，点击右上角「新建项目」创建第一个项目！"
        />
      ) : (
        <Row gutter={[16, 16]}>
          {projectList.map((item) => (
            <Col xs={24} sm={12} lg={8} key={item.id}>
              <Card
                hoverable
                title={<span style={{ fontWeight: 'bold' }}>{item.name}</span>}
                extra={<Tag color="blue">{item.course}</Tag>}
                style={{ height: '100%' }}
                styles={{ body: { paddingBottom: '12px' } }}
                actions={[
                  <Button
                    key="bianji"
                    type="text"
                    icon={<EditOutlined />}
                    onClick={() => handleOpenEdit(item)}
                    style={{ width: '100%' }}
                  >
                    编辑
                  </Button>,
                  <Button
                    key="shanchu"
                    type="text"
                    danger
                    icon={<DeleteOutlined />}
                    onClick={() => handleOpenShanchu(item)}
                    style={{ width: '100%' }}
                  >
                    删除
                  </Button>
                ]}
              >
                {/* 项目简介 */}
                <p
                  style={{
                    color: '#595959',
                    minHeight: '42px',
                    lineHeight: '21px',
                    margin: '0 0 12px 0'
                  }}
                >
                  {item.description}
                </p>

                {/* 本地目录展示与一键打开按钮 */}
                <div
                  className="xiangmumuluqu"
                  style={{
                    fontSize: '12px',
                    color: '#8c8c8c',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '8px'
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      overflow: 'hidden',
                      flex: 1
                    }}
                  >
                    <FolderOutlined />
                    <span
                      title={item.folderPath}
                      style={{
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      {item.folderPath}
                    </span>
                  </div>

                  <Button
                    type="link"
                    size="small"
                    icon={<FolderOpenOutlined />}
                    onClick={() => handleDakaiMulu(item.folderPath)}
                    style={{ padding: '0 4px', flexShrink: 0 }}
                  >
                    打开目录
                  </Button>
                </div>
              </Card>
            </Col>
          ))}
        </Row>
      )}

      {/* 3. 新建 / 编辑项目 Modal 对话框（复用同一个弹窗） */}
      <Modal
        title={bianjiXiangmu ? '编辑实训项目' : '新建教学实训项目'}
        open={isModalOpen}
        onCancel={handleCloseModal}
        onOk={() => form.submit()}
        okText={bianjiXiangmu ? '保存修改' : '创建'}
        cancelText="取消"
      >
        <Form form={form} layout="vertical" onFinish={handleFormFinish}>
          <Form.Item
            label="项目名称"
            name="name"
            rules={[{ required: true, message: '请输入项目名称！' }]}
          >
            <Input placeholder="例如：金融数据上链存证系统" />
          </Form.Item>

          <Form.Item
            label="所属课程"
            name="course"
            rules={[{ required: true, message: '请输入所属课程名称！' }]}
          >
            <Input placeholder="例如：区块链技术原理及应用" />
          </Form.Item>

          <Form.Item label="本地项目目录">
            <Space.Compact style={{ width: '100%' }}>
              <Form.Item name="folderPath" noStyle>
                <Input placeholder="请点击右侧按钮选择项目文件夹（选填）" />
              </Form.Item>
              <Button icon={<FolderOpenOutlined />} onClick={handleXuanzeMulu}>
                选择文件夹
              </Button>
            </Space.Compact>
          </Form.Item>

          <Form.Item label="项目简介" name="description">
            <Input.TextArea
              rows={3}
              placeholder="简要描述项目的核心目标、技术栈或成果要求（选填）"
            />
          </Form.Item>
        </Form>
      </Modal>

      {/* 4. 删除项目二次确认弹窗 */}
      <Modal
        title={
          <Space>
            <ExclamationCircleOutlined style={{ color: '#faad14' }} />
            <span>确认移除项目记录</span>
          </Space>
        }
        open={shanchuKai}
        onCancel={() => setShanchuKai(false)}
        afterClose={() => setShanchuXiangmu(null)}
        footer={[
          <Button key="quxiao" onClick={() => setShanchuKai(false)}>
            取消
          </Button>,
          <Button key="queding" type="primary" danger onClick={handleQuerenShanchu}>
            确定移除
          </Button>
        ]}
      >
        <p style={{ marginBottom: 8 }}>确定要从工作台移除项目「{shanchuXiangmu?.name}」吗？</p>
        <p style={{ color: '#8c8c8c', fontSize: '13px', margin: 0 }}>
          仅从工作台删除记录（含名下任务），不会删除电脑上的真实文件夹。
        </p>
      </Modal>
    </div>
  )
}

Projects.propTypes = {
  // 全部项目数据
  projectList: PropTypes.array,
  // 新增项目回调
  onAddProject: PropTypes.func,
  // 更新项目回调
  onUpdateProject: PropTypes.func,
  // 删除项目回调
  onDeleteProject: PropTypes.func
}
