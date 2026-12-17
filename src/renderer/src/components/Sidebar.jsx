import { Layout, Menu } from 'antd'
import { DashboardOutlined, ProjectOutlined, CheckSquareOutlined } from '@ant-design/icons'
import logoPic from '../assets/pic2.png'
import PropTypes from 'prop-types'

const { Sider } = Layout

export default function Sidebar({ current, onMenuChange }) {
  const caidanXiang = [
    {
      key: 'dashboard',
      icon: <DashboardOutlined />,
      label: '工作台首页'
    },
    {
      key: 'projects',
      icon: <ProjectOutlined />,
      label: '项目管理'
    },
    {
      key: 'tasks',
      icon: <CheckSquareOutlined />,
      label: '任务管理'
    }
  ]

  const handleMenuClick = ({ key }) => {
    if (onMenuChange) {
      onMenuChange(key)
    }
  }

  return (
    <Sider className="zuocecaidan" width={220} theme="dark">
      <div className="caidanlogo">
        <img className="logogutupian" src={logoPic} alt="logo" />
        <span>USY Studio</span>
      </div>
      <Menu
        theme="dark"
        mode="inline"
        items={caidanXiang}
        selectedKeys={[current]}
        onClick={handleMenuClick}
      />
    </Sider>
  )
}

Sidebar.propTypes = {
  // 当前选中的菜单项
  current: PropTypes.string,
  // 菜单切换回调
  onMenuChange: PropTypes.func
}
