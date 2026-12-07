const WXAPI = require('apifm-wxapi')

async function showTabBarBadge(noTabBarPage) {
  const res = await WXAPI.shippingCarInfo()
  let number = 0
  if (res.code === 0) {
    number = (res.data.items || []).reduce((sum, item) => sum + Number(item.number || 1), 0)
  }

  if (!noTabBarPage) {
    if (number === 0) {
      wx.removeTabBarBadge({ index: 2 })
    } else {
      wx.setTabBarBadge({ index: 2, text: number + '' })
    }
  }
  return number
}

module.exports = {
  showTabBarBadge: showTabBarBadge
}
