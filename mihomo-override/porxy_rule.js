const SETTINGS = {
  // 总开关：false 时脚本完全不修改配置
  enable: true,

  // 嗅探：从 TLS/HTTP/QUIC 中还原域名，让域名规则对 IP 直连流量也生效
  enableSniffer: true,

  // 阻断 Google 的 UDP/443（QUIC），强制回退 TCP
  // 只影响 Google，不阻断全部 QUIC，避免其他应用重试
  enableGoogleQuicBlock: true,

  // 广告/追踪拦截：依赖 geosite 的 category-ads-all
  enableAdBlock: true,

  // 规则集订阅：联网下载并定期更新，名单见下方 RULE_PROVIDERS
  enableRuleProviders: true,

  // 广告库（anti-AD 官方 MRS，需要 Mihomo 1.18.7 或以上）
  // 关闭后只剩内置 category-ads-all，拦截率明显下降
  enableAdList: true,

  // 国内直连域名库（约 2.2MB），覆盖不在 geosite:cn 里的国内站点
  // 关闭后国内直连只剩 GEOSITE,cn 与 GEOIP,CN
  enableDirectList: true,

  // 规则集更新间隔（秒）
  ruleProviderInterval: 86400,

  // DNS 接管：false 时保留客户端原有 DNS，不做任何合并
  enableDNS: true,

  // IPv6：开启后允许 v6 出入站与 AAAA 解析
  // 注意 WiFi 无 v6 时，IPv6-only 节点仍连不上（本机无 v6 出口）
  enableIPv6: true,

  // Telegram 的 IP-ASN 规则（ASN 59930），需要 ASN.mmdb 存在
  enableTelegramAsn: true,

  // 多 IP 并发拨号：同一域名解析出多个 IP 时并发连接取最快
  // 能减少单 IP 超时，代价是少量额外的并发连接
  enableTcpConcurrent: true,

  // 记住手动选择的节点与策略组，内核重启后保留
  storeSelected: true,

  // TUN 模式下把系统 DNS 劫持到内核
  // 仅在客户端本来没有 tun.dns-hijack 时补 any:53，不覆盖已有设置
  enableTunDnsHijack: true,

  // 测速地址：返回 204 即可，gstatic 稳定且体积最小
  testUrl: 'https://www.gstatic.com/generate_204',

  // 测速间隔（秒）：节点多时 300 会让后台探测请求翻倍，600 更均衡
  testInterval: 600,

  // 延迟容差（毫秒）：新节点比当前快超过该值才切换，防止频繁抖动
  testTolerance: 50,

  // 单次测速超时（毫秒）：低于 3000 容易把慢节点误判为超时
  testTimeout: 5000,

  // 负载均衡成员数量：每个成员组在客户端单独选择一个节点或自动组
  // 修改数量后重新应用脚本；建议选择不同节点，避免重复出口
  loadBalanceSlots: 3,

  // 图标库前缀：Qure 图标集，地区旗帜同样在此目录（如 HK.png、JP.png）
  iconBase: 'https://fastly.jsdelivr.net/gh/Koolson/Qure/IconSet/Color/'
};

// 机场官网/订阅域名：直连，更新订阅与浏览官网不消耗代理流量
// 格式：'example.com'（按需填写，留空则不加任何直连规则）
const DIRECT_DOMAINS = [
];

// 自定义规则：追加在 MATCH 之前，格式与 mihomo 规则一致
// 例：'DOMAIN-SUFFIX,my-emby.example.com,Emby'
const CUSTOM_RULES = [
];

// 广告误杀恢复：优先于广告库，必须明确指定出口；不自动继续匹配后续规则。
// 例：'DOMAIN-SUFFIX,example.com,自选节点' 或 'DOMAIN,api.example.com,DIRECT'
const AD_ALLOW_RULES = [
];

// 自定义广告黑名单：受 enableAdBlock 总开关控制。
// 例：'DOMAIN-SUFFIX,example-ad.com,REJECT'
const AD_BLOCK_RULES = [
];

// 节点域名被污染、换 DNS 仍拿不到真实 IP 时，在此写死 IP
const NODE_HOSTS = {
};

// 规则集订阅：均为公开通用名单，不含个人订阅信息
// adblock   anti-AD 广告库（domain，约 10 万条）
// direct-cn Loyalsoldier 国内直连域名（domain，约 2.2MB）
// cncidr    Loyalsoldier 国内 IP 段（ipcidr）
const RULE_PROVIDERS = {
  adblock: {
    url: 'https://raw.githubusercontent.com/privacy-protection-tools/anti-ad.github.io/master/docs/mihomo.mrs',
    path: './ruleset/adblock.mrs',
    behavior: 'domain',
    format: 'mrs'
  },
  'direct-cn': {
    url: 'https://fastly.jsdelivr.net/gh/Loyalsoldier/clash-rules@release/direct.txt',
    path: './ruleset/direct-cn.yaml',
    behavior: 'domain',
    format: 'yaml'
  },
  cncidr: {
    url: 'https://fastly.jsdelivr.net/gh/Loyalsoldier/clash-rules@release/cncidr.txt',
    path: './ruleset/cncidr.yaml',
    behavior: 'ipcidr',
    format: 'yaml'
  }
};

const ICON = SETTINGS.iconBase;

const RESERVED = new Set([
  'DIRECT', 'REJECT', 'REJECT-DROP', 'PASS', 'GLOBAL', 'COMPATIBLE',
  'DIRECT', 'REJECT',
  '自选节点', '自动选择', '故障转移', '负载均衡',
  '谷歌服务', '微软服务', '苹果服务', '游戏平台', '社交媒体', '开发工具', '国内媒体',
  '金融支付', '国外电商', '网站测速',
  '流媒体', 'AI', 'Telegram', 'Emby', '广告追踪', '漏网之鱼',
  '香港节点', '台湾节点', '日本节点', '新加坡节点', '美国节点',
  '韩国节点', '英国节点', '德国节点', '印度节点'
]);

const JUNK =
  /剩余流量|套餐到期|距离下次|到期时间|订阅链接|流量重置|看不到节点|更换客户端/;

const REGIONS = [
  { name: '香港节点', icon: 'HK.png', re: /香港|港岛|九龙|🇭🇰|\bHK\b|Hong[ -]?Kong/i },
  { name: '台湾节点', icon: 'TW.png', re: /台湾|台灣|🇹🇼|\bTW\b|Taiwan/i },
  { name: '日本节点', icon: 'JP.png', re: /日本|🇯🇵|东京|大阪|名古屋|福冈|横滨|\bJP\b|Tokyo|Osaka|Japan/i },
  { name: '新加坡节点', icon: 'SG.png', re: /新加坡|狮城|🇸🇬|\bSG\b|Singapore/i },
  { name: '美国节点', icon: 'US.png', re: /美国|美國|🇺🇸|洛杉矶|洛杉磯|凤凰城|纽约|西雅图|圣何塞|达拉斯|硅谷|芝加哥|迈阿密|波特兰|\bUS\b|United States/i },
  { name: '韩国节点', icon: 'KR.png', re: /韩国|韓國|🇰🇷|首尔|釜山|\bKR\b|Seoul|Korea/i },
  { name: '英国节点', icon: 'UK.png', re: /英国|英國|🇬🇧|伦敦|曼彻斯特|\bUK\b|London|United Kingdom/i },
  { name: '德国节点', icon: 'DE.png', re: /德国|德國|🇩🇪|法兰克福|柏林|\bDE\b|Frankfurt|Germany/i },
  { name: '印度节点', icon: 'IN.png', re: /印度(?!尼西亚)|🇮🇳|India/i }
];

function uniq(list) {
  return Array.from(new Set(list.filter(Boolean)));
}

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function getProviderNames(config) {
  const raw = config['proxy-providers'];
  if (!isObject(raw)) return [];
  return Object.keys(raw).filter(name => name.trim().length > 0);
}

function cleanProxyList(rawProxies) {
  const result = [];
  const seen = new Set();
  const nameCounts = new Map();
  const renamed = [];
  const dropped = [];

  for (const proxy of rawProxies) {
    if (!isObject(proxy) || typeof proxy.name !== 'string') {
      dropped.push(String(proxy && proxy.name));
      continue;
    }

    const originalName = proxy.name.trim();
    if (!originalName || JUNK.test(originalName)) {
      dropped.push(originalName);
      continue;
    }

    const type = String(proxy.type || '').toLowerCase();
    if (['direct', 'reject', 'dns'].includes(type)) {
      dropped.push(originalName);
      continue;
    }

    let name = originalName;
    if (RESERVED.has(name) || /^均衡成员 \d+$/.test(name)) name = `${name} [节点]`;

    const baseName = name;
    let count = nameCounts.get(baseName) || 1;
    while (seen.has(name) || RESERVED.has(name)) {
      count += 1;
      name = `${baseName} #${count}`;
    }
    nameCounts.set(baseName, count);
    seen.add(name);

    if (name !== originalName) renamed.push(`${originalName} → ${name}`);
    proxy.name = name;
    result.push(proxy);
  }

  return { list: result, renamed, dropped };
}

function buildRegionGroups(nodes) {
  const groups = [];
  const names = [];
  const classified = new Set();

  for (const region of REGIONS) {
    const matches = nodes.filter(nodeName => region.re.test(nodeName));
    if (!matches.length) continue;

    matches.forEach(name => classified.add(name));
    groups.push({
      name: region.name,
      type: 'url-test',
      proxies: matches,
      url: SETTINGS.testUrl,
      interval: SETTINGS.testInterval,
      tolerance: SETTINGS.testTolerance,
      timeout: SETTINGS.testTimeout,
      lazy: true,
      hidden: true,
      icon: ICON + region.icon
    });
    names.push(region.name);
  }

  return { groups, names, classified };
}

function buildGroups(nodes, providerNames, regionGroups, regionNames) {
  const hasCandidates = nodes.length > 0 || providerNames.length > 0;
  const useProviders = providerNames.length ? { use: providerNames } : {};

  const mainProxies = uniq([
    ...(hasCandidates ? ['负载均衡'] : []),
    ...regionNames,
    ...nodes,
    'DIRECT'
  ]);

  const proxyFirst = uniq([
    '自选节点',
    ...(hasCandidates ? ['负载均衡'] : []),
    'DIRECT',
    'REJECT',
    ...regionNames
  ]);

  // 保留原来的默认选择，同时统一各应用组的可选项。
  const directFirst = uniq(['DIRECT', ...proxyFirst]);
  const aiProxies = proxyFirst;

  const groups = [
    { name: '自选节点', type: 'select', proxies: mainProxies, ...useProviders, icon: ICON + 'Proxy.png' }
  ];

  if (hasCandidates) {
    const slotCount = Number.isInteger(SETTINGS.loadBalanceSlots)
      ? Math.min(16, Math.max(1, SETTINGS.loadBalanceSlots))
      : 3;
    const slotNames = [];
    for (let index = 0; index < slotCount; index += 1) {
      const name = `均衡成员 ${index + 1}`;
      slotNames.push(name);
      // 首次加载时轮流预选不同节点，后续由 store-selected 记住手选结果。
      const preferred = nodes.length ? nodes[index % nodes.length] : undefined;
      groups.push({
        name,
        type: 'select',
        proxies: uniq([preferred, ...nodes, ...regionNames]),
        ...useProviders,
        icon: ICON + 'Proxy.png'
      });
    }

    groups.push({
      name: '负载均衡',
      type: 'load-balance',
      proxies: slotNames,
      url: SETTINGS.testUrl,
      interval: SETTINGS.testInterval,
      timeout: SETTINGS.testTimeout,
      strategy: 'consistent-hashing',
      lazy: true,
      hidden: true,
      icon: ICON + 'Loop.png'
    });
  }

  groups.push(...regionGroups);

  groups.push(
    { name: '谷歌服务', type: 'select', proxies: proxyFirst, icon: ICON + 'Google.png' },
    { name: '游戏平台', type: 'select', proxies: directFirst, icon: ICON + 'Game.png' },
    { name: '社交媒体', type: 'select', proxies: proxyFirst, icon: ICON + 'Facebook.png' },
    { name: '开发工具', type: 'select', proxies: proxyFirst, icon: ICON + 'GitHub.png' },
    { name: '流媒体', type: 'select', proxies: proxyFirst, icon: ICON + 'YouTube.png' },
    { name: 'AI', type: 'select', proxies: aiProxies, icon: ICON + 'ChatGPT.png' },
    { name: 'Telegram', type: 'select', proxies: proxyFirst, icon: ICON + 'Telegram.png' },
    { name: 'Emby', type: 'select', proxies: proxyFirst, icon: ICON + 'Emby.png' },
    { name: '金融支付', type: 'select', proxies: proxyFirst, icon: ICON + 'PayPal.png' },
    { name: '国外电商', type: 'select', proxies: proxyFirst, icon: ICON + 'Amazon.png' },
    { name: '广告追踪', type: 'select', proxies: uniq(['REJECT', ...proxyFirst]), icon: ICON + 'Advertising.png' },
    { name: '漏网之鱼', type: 'select', proxies: proxyFirst, icon: ICON + 'Final.png' }
  );

  return groups;
}

function keepRelayGroups(config, nodeNames) {
  const rawProxies = Array.isArray(config.proxies) ? config.proxies : [];
  const refs = new Set();

  for (const proxy of rawProxies) {
    const dep = proxy && proxy['dialer-proxy'];
    if (typeof dep === 'string' && dep && dep !== 'DIRECT' && !nodeNames.has(dep)) {
      refs.add(dep);
    }
  }
  if (!refs.size) return [];

  const original = Array.isArray(config['proxy-groups']) ? config['proxy-groups'] : [];
  const byName = new Map(
    original.filter(isObject).map(group => [group.name, group])
  );

  const kept = [];
  const visited = new Set();
  const queue = [...refs];

  while (queue.length) {
    const name = queue.pop();
    if (visited.has(name)) continue;
    visited.add(name);

    const group = byName.get(name);
    if (!group || RESERVED.has(group.name)) continue;

    kept.push(group);
    for (const member of Array.isArray(group.proxies) ? group.proxies : []) {
      if (byName.has(member)) queue.push(member);
    }
  }

  const valid = new Set([...nodeNames, ...kept.map(g => g.name), 'DIRECT', 'REJECT']);
  return kept
    .map(group => ({ ...group, proxies: uniq((group.proxies || []).filter(m => valid.has(m))) }))
    .filter(group => group.proxies.length > 0);
}

function buildRules() {
  const rules = [
    'IP-CIDR,192.168.0.0/16,DIRECT,no-resolve',
    'IP-CIDR,10.0.0.0/8,DIRECT,no-resolve',
    'IP-CIDR,172.16.0.0/12,DIRECT,no-resolve',
    'IP-CIDR,127.0.0.0/8,DIRECT,no-resolve',
    'IP-CIDR,100.64.0.0/10,DIRECT,no-resolve',
    'IP-CIDR6,::1/128,DIRECT,no-resolve',
    'IP-CIDR6,fc00::/7,DIRECT,no-resolve',
    'IP-CIDR6,fe80::/10,DIRECT,no-resolve',

    'DOMAIN-SUFFIX,lan,DIRECT',
    'DOMAIN-SUFFIX,local,DIRECT',
    'DOMAIN-SUFFIX,home.arpa,DIRECT',
    'GEOSITE,private,DIRECT'
  ];

  for (const domain of DIRECT_DOMAINS) {
    rules.push(`DOMAIN-SUFFIX,${domain},DIRECT`);
  }

  rules.push(...AD_ALLOW_RULES);
  if (SETTINGS.enableAdBlock) {
    rules.push(...AD_BLOCK_RULES);
    rules.push('GEOSITE,category-ads-all,广告追踪');
    if (SETTINGS.enableRuleProviders && SETTINGS.enableAdList) {
      rules.push('RULE-SET,adblock,广告追踪');
    }
  }

  if (SETTINGS.enableGoogleQuicBlock) {
    rules.push('AND,((NETWORK,UDP),(DST-PORT,443),(GEOSITE,google)),REJECT');
  }

  rules.push(
    'DOMAIN-SUFFIX,openai.com,AI',
    'DOMAIN-SUFFIX,chatgpt.com,AI',
    'DOMAIN-SUFFIX,oaistatic.com,AI',
    'DOMAIN-SUFFIX,oaiusercontent.com,AI',
    'DOMAIN-SUFFIX,sora.com,AI',
    'DOMAIN-SUFFIX,anthropic.com,AI',
    'DOMAIN-SUFFIX,claude.ai,AI',
    'DOMAIN-SUFFIX,gemini.google.com,AI',
    'DOMAIN-SUFFIX,generativelanguage.googleapis.com,AI',
    'DOMAIN-SUFFIX,aistudio.google.com,AI',
    'DOMAIN-SUFFIX,ai.google.dev,AI',
    'DOMAIN-SUFFIX,perplexity.ai,AI',
    'DOMAIN-SUFFIX,poe.com,AI',
    'DOMAIN-SUFFIX,midjourney.com,AI',
    'DOMAIN-SUFFIX,x.ai,AI',
    'DOMAIN-SUFFIX,grok.com,AI'
  );

  rules.push(
    'DOMAIN-SUFFIX,amazon.cn,DIRECT',
    'GEOSITE,paypal,金融支付',
    'GEOSITE,stripe,金融支付',
    'DOMAIN-SUFFIX,coinbase.com,金融支付',
    'GEOSITE,binance,金融支付',
    'GEOSITE,okx,金融支付',
    'GEOSITE,amazon,国外电商',
    'GEOSITE,ebay,国外电商'
  );

  rules.push(
    'GEOSITE,youtube,流媒体',
    'GEOSITE,netflix,流媒体',
    'GEOSITE,disney,流媒体',
    'GEOSITE,hbo,流媒体',
    'GEOSITE,hulu,流媒体',
    'GEOSITE,primevideo,流媒体',
    'GEOSITE,spotify,流媒体',
    'GEOSITE,twitch,流媒体',
    'GEOSITE,tiktok,流媒体',
    'DOMAIN-SUFFIX,tv.apple.com,流媒体',
    'DOMAIN-SUFFIX,paramountplus.com,流媒体',
    'DOMAIN-SUFFIX,peacocktv.com,流媒体',
    'DOMAIN-SUFFIX,twitch.tv,流媒体',
    'DOMAIN-SUFFIX,primevideo.com,流媒体'
  );

  rules.push(
    'GEOSITE,twitter,社交媒体',
    'GEOSITE,facebook,社交媒体',
    'GEOSITE,instagram,社交媒体',
    'GEOSITE,reddit,社交媒体',
    'GEOSITE,discord,社交媒体',
    'GEOSITE,whatsapp,社交媒体',
    'GEOSITE,line,社交媒体',
    'GEOSITE,signal,社交媒体'
  );

  rules.push(
    'GEOSITE,steam,游戏平台',
    'GEOSITE,epicgames,游戏平台',
    'GEOSITE,ea,游戏平台',
    'GEOSITE,playstation,游戏平台',
    'GEOSITE,xbox,游戏平台',
    'GEOSITE,ubisoft,游戏平台',
    'GEOSITE,blizzard,游戏平台',
    'GEOSITE,nintendo,游戏平台',
    'GEOSITE,category-games,游戏平台',
    'DOMAIN-SUFFIX,battle.net,游戏平台'
  );

  rules.push(
    'DOMAIN-SUFFIX,googleapis.cn,谷歌服务',
    'DOMAIN-SUFFIX,gvt1.com,谷歌服务',
    'DOMAIN-SUFFIX,gvt2.com,谷歌服务',
    'DOMAIN-SUFFIX,gvt3.com,谷歌服务',
    'DOMAIN-SUFFIX,xn--ngstr-lra8j.com,谷歌服务',
    'DOMAIN-SUFFIX,challenges.cloudflare.com,谷歌服务',
    'GEOSITE,google-play,谷歌服务',
    'GEOSITE,google,谷歌服务'
  );

  rules.push(
    'DOMAIN-SUFFIX,copilot.microsoft.com,AI',
    'DOMAIN-SUFFIX,githubcopilot.com,AI'
  );

  rules.push(
    'DOMAIN-SUFFIX,emby.media,Emby',
    'DOMAIN-SUFFIX,plex.tv,Emby',
    'DOMAIN-KEYWORD,emby,Emby',
    'DOMAIN-KEYWORD,plex,Emby'
  );

  rules.push('GEOSITE,telegram,Telegram');
  if (SETTINGS.enableTelegramAsn) {
    rules.push('IP-ASN,59930,Telegram');
  }

  rules.push(
    'DOMAIN-SUFFIX,github.com,开发工具',
    'DOMAIN-SUFFIX,githubusercontent.com,开发工具',
    'DOMAIN-SUFFIX,github.io,开发工具',
    'DOMAIN-SUFFIX,ghcr.io,开发工具',
    'DOMAIN-SUFFIX,quay.io,开发工具',
    'DOMAIN-SUFFIX,gcr.io,开发工具',
    'DOMAIN-SUFFIX,docker.com,开发工具',
    'DOMAIN-SUFFIX,docker.io,开发工具',
    'GEOSITE,github,开发工具',
    'GEOSITE,docker,开发工具',
    'GEOSITE,gitlab,开发工具',
    'DOMAIN-SUFFIX,npmjs.com,开发工具',
    'DOMAIN-SUFFIX,pypi.org,开发工具',
    'DOMAIN-SUFFIX,pythonhosted.org,开发工具',
    'DOMAIN-SUFFIX,stackoverflow.com,开发工具',
    'DOMAIN-SUFFIX,stackexchange.com,开发工具'
  );

  if (SETTINGS.enableRuleProviders && SETTINGS.enableDirectList) {
    rules.push('RULE-SET,cncidr,DIRECT');
    rules.push('RULE-SET,direct-cn,DIRECT');
  }

  rules.push(
    'GEOSITE,cn,DIRECT',
    'GEOIP,CN,DIRECT'
  );

  rules.push(...CUSTOM_RULES);
  rules.push('MATCH,漏网之鱼');

  return rules;
}

function mergeSniffer(config) {
  const previous = isObject(config.sniffer) ? config.sniffer : {};

  if (!SETTINGS.enableSniffer) {
    config.sniffer = { ...previous, enable: false };
    return;
  }

  const previousSniff = isObject(previous.sniff) ? previous.sniff : {};
  const previousSkip = Array.isArray(previous['skip-domain']) ? previous['skip-domain'] : [];

  const mergePorts = (section, defaults) => ({
    ...(isObject(previousSniff[section]) ? previousSniff[section] : {}),
    ports: uniq([
      ...((isObject(previousSniff[section]) && Array.isArray(previousSniff[section].ports))
        ? previousSniff[section].ports
        : []),
      ...defaults
    ])
  });

  config.sniffer = {
    ...previous,
    enable: true,
    'force-dns-mapping': true,
    'parse-pure-ip': true,
    'override-destination': true,
    sniff: {
      ...previousSniff,
      TLS: mergePorts('TLS', [443, 8443]),
      HTTP: mergePorts('HTTP', [80, 8080]),
      QUIC: mergePorts('QUIC', [443])
    },
    'skip-domain': uniq([
      ...previousSkip,
      '+.push.apple.com',
      '+.msftconnecttest.com',
      'time.windows.com'
    ])
  };
}

function configureDNS(config) {
  if (!SETTINGS.enableDNS) return;

  const previous = isObject(config.dns) ? config.dns : {};
  const previousFilter = Array.isArray(previous['fake-ip-filter'])
    ? previous['fake-ip-filter']
    : [];

  config.dns = {
    ...previous,
    enable: true,
    listen: ':1053',
    ipv6: SETTINGS.enableIPv6,
    'prefer-h3': false,
    'respect-rules': false,
    'enhanced-mode': 'fake-ip',
    'fake-ip-range': '198.18.0.1/16',
    'fake-ip-filter': uniq([
      ...previousFilter,
      '+.lan',
      '+.local',
      'localhost',
      '+.msftconnecttest.com',
      '+.msftncsi.com',
      'time.windows.com',
      'time.nist.gov',
      '+.pool.ntp.org'
    ]),
    'default-nameserver': ['223.5.5.5', '119.29.29.29'],
    nameserver: ['https://doh.pub/dns-query', 'https://1.12.12.12/dns-query'],
    'proxy-server-nameserver': ['https://1.12.12.12/dns-query', 'https://doh.pub/dns-query']
  };

  delete config.dns.fallback;
  delete config.dns['fallback-filter'];
}

function validateConfig(groups, rules, providerNames) {
  const problems = [];
  const groupNames = new Set(groups.map(group => group.name));
  const valid = new Set([...RESERVED, ...groupNames]);
  for (const group of groups) {
    for (const member of Array.isArray(group.proxies) ? group.proxies : []) {
      valid.add(member);
    }
  }

  for (const group of groups) {
    const members = Array.isArray(group.proxies) ? group.proxies : [];
    if (!members.length && !(Array.isArray(group.use) && group.use.length)) {
      problems.push(`策略组「${group.name}」没有可用候选`);
    }
    for (const member of members) {
      if (!valid.has(member) && member !== group.name) {
        problems.push(`策略组「${group.name}」引用了未知名称「${member}」`);
      }
    }
  }

  for (const rule of rules) {
    const parts = String(rule).split(',');
    if (parts[0].trim() === 'RULE-SET') {
      const name = parts[1] ? parts[1].trim() : '';
      if (!providerNames.has(name)) {
        problems.push(`规则「${rule}」引用了未定义的规则集「${name}」`);
      }
    }
    let target = parts[parts.length - 1].trim();
    if (target === 'no-resolve' || target === 'src') {
      target = parts[parts.length - 2] ? parts[parts.length - 2].trim() : '';
    }
    if (target && !valid.has(target)) {
      problems.push(`规则「${rule}」指向未知策略「${target}」`);
    }
  }

  return problems;
}

function main(config) {
  if (!SETTINGS.enable || !isObject(config)) return config;

  if (!Array.isArray(config.proxies)) config.proxies = [];

  const { list: cleanProxies, renamed, dropped } = cleanProxyList(config.proxies);
  config.proxies = cleanProxies;

  const nodes = cleanProxies.map(proxy => proxy.name);
  const nodeNames = new Set(nodes);
  const providerNames = getProviderNames(config);

  config.mode = 'rule';
  config.ipv6 = SETTINGS.enableIPv6;
  if (SETTINGS.enableTcpConcurrent) config['tcp-concurrent'] = true;

  const { groups: regionGroups, names: regionNames, classified } = buildRegionGroups(nodes);
  const groups = buildGroups(nodes, providerNames, regionGroups, regionNames);

  const relayGroups = keepRelayGroups(config, nodeNames);
  if (relayGroups.length) {
    const occupied = new Set(groups.map(group => group.name));
    for (const group of relayGroups) {
      if (!occupied.has(group.name)) {
        groups.push(group);
        occupied.add(group.name);
      }
    }
  }

  config['proxy-groups'] = groups;
  const rules = buildRules();
  config.rules = rules;

  if (SETTINGS.enableRuleProviders) {
    const providers = {};
    if (SETTINGS.enableAdList) {
      providers.adblock = { type: 'http', interval: SETTINGS.ruleProviderInterval, ...RULE_PROVIDERS.adblock };
    }
    if (SETTINGS.enableDirectList) {
      providers['direct-cn'] = { type: 'http', interval: SETTINGS.ruleProviderInterval, ...RULE_PROVIDERS['direct-cn'] };
      providers.cncidr = { type: 'http', interval: SETTINGS.ruleProviderInterval, ...RULE_PROVIDERS.cncidr };
    }
    if (Object.keys(providers).length) {
      config['rule-providers'] = {
        ...(isObject(config['rule-providers']) ? config['rule-providers'] : {}),
        ...providers
      };
    }
  }

  mergeSniffer(config);
  configureDNS(config);

  if (Object.keys(NODE_HOSTS).length) {
    config.hosts = { ...(isObject(config.hosts) ? config.hosts : {}), ...NODE_HOSTS };
  }

  if (SETTINGS.storeSelected) {
    config.profile = { ...(isObject(config.profile) ? config.profile : {}), 'store-selected': true };
  }

  if (SETTINGS.enableTunDnsHijack && isObject(config.tun) && !config.tun['dns-hijack']) {
    config.tun['dns-hijack'] = ['any:53'];
  }

  if (SETTINGS.enableIPv6 && isObject(config.tun) && !config.tun['inet6-address']) {
    config.tun['inet6-address'] = ['fdfe:dcba:9876::1/126'];
  }

  const problems = validateConfig(
    groups,
    rules,
    new Set(Object.keys(isObject(config['rule-providers']) ? config['rule-providers'] : {}))
  );
  if (problems.length) {
    console.warn('[Mihomo Override] 配置检查发现问题：\n' + problems.join('\n'));
  }

  const unclassified = nodes.filter(name => !classified.has(name)).length;
  if (dropped.length || renamed.length || unclassified) {
    console.warn(
      `[Mihomo Override] 节点 ${config.proxies.length + dropped.length} → ${nodes.length}` +
      `，过滤 ${dropped.length}${dropped.length ? '（' + uniq(dropped).slice(0, 6).join(' / ') + '）' : ''}` +
      `，重命名 ${renamed.length}` +
      `，未分类 ${unclassified}`
    );
  }

  return config;
}
