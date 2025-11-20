# 项目技术与能力总结文档

## 一、项目技术栈
本项目是一个**Web3全栈应用**，核心技术栈覆盖“链上合约+数据索引+前端交互”三个环节：
| 技术模块       | 具体技术/工具                          | 作用说明                                  |
|----------------|----------------------------------------|-------------------------------------------|
| 智能合约开发   | Solidity + Truffle                     | 编写合约、编译+部署到Sepolia测试网        |
| 链上数据索引   | The Graph（Subgraph）                  | 监听合约事件，将链上数据结构化存储并提供查询 |
| 前端交互       | HTML/CSS + JavaScript + ethers.js      | 连接MetaMask钱包、调用合约、查询子图数据  |
| 网络与工具     | Sepolia测试网 + Arbitrum Sepolia测试网 + 链桥 | 提供链上环境、跨链测试币支持              |


## 二、项目核心能力
这个项目实现了**“链上交易上链→数据索引→前端查询展示”的完整Web3数据链路**，具体能力包括：
1. **钱包连接与合约交互**：
   - 前端通过ethers.js连接MetaMask钱包，实现链下账户与链上合约的绑定；
   - 支持调用合约的`transferWithData`方法，将加密数据（如消息）随ETH转账上链。

2. **链上数据结构化索引**：
   - 通过The Graph开发子图，自动监听合约的`TransferWithData`事件；
   - 将链上的交易哈希、发送方、接收方、加密数据、时间戳等信息结构化存储，支持复杂条件查询（如按交易哈希过滤）。

3. **跨链资源调度（测试环境）**：
   - 利用链桥实现Sepolia测试网ETH跨链到Arbitrum Sepolia测试网，解决子图发布的Gas费需求；
   - 理解多链生态下的资产流转逻辑，为后续多链应用开发打下基础。

4. **前端数据可视化**：
   - 通过GraphQL查询子图数据，将链上交易信息（如加密数据、转账双方）在前端页面展示；
   - 实现“输入交易哈希→查询对应数据”的交互功能，完成从链上到前端的全链路闭环。


## 三、项目价值与延伸
这个项目是Web3开发的**入门级全链路实践**，既覆盖了“合约-索引-前端”的技术闭环，也模拟了真实Web3应用的核心流程（链上数据上链→索引→前端消费）。后续可延伸的方向包括：
- 扩展子图的查询维度（如按发送方/接收方过滤数据）；
- 对接主网环境，实现真实资产的链上交互；
- 增加数据解密功能，将链上加密数据在前端安全解析展示。


# Getting Started with Create React App

This project was bootstrapped with [Create React App](https://github.com/facebook/create-react-app).

## Available Scripts

In the project directory, you can run:

### `npm start`

Runs the app in the development mode.\
Open [http://localhost:3000](http://localhost:3000) to view it in your browser.

The page will reload when you make changes.\
You may also see any lint errors in the console.

### `npm test`

Launches the test runner in the interactive watch mode.\
See the section about [running tests](https://facebook.github.io/create-react-app/docs/running-tests) for more information.

### `npm run build`

Builds the app for production to the `build` folder.\
It correctly bundles React in production mode and optimizes the build for the best performance.

The build is minified and the filenames include the hashes.\
Your app is ready to be deployed!

See the section about [deployment](https://facebook.github.io/create-react-app/docs/deployment) for more information.

### `npm run eject`

**Note: this is a one-way operation. Once you `eject`, you can't go back!**

If you aren't satisfied with the build tool and configuration choices, you can `eject` at any time. This command will remove the single build dependency from your project.

Instead, it will copy all the configuration files and the transitive dependencies (webpack, Babel, ESLint, etc) right into your project so you have full control over them. All of the commands except `eject` will still work, but they will point to the copied scripts so you can tweak them. At this point you're on your own.

You don't have to ever use `eject`. The curated feature set is suitable for small and middle deployments, and you shouldn't feel obligated to use this feature. However we understand that this tool wouldn't be useful if you couldn't customize it when you are ready for it.

## Learn More

You can learn more in the [Create React App documentation](https://facebook.github.io/create-react-app/docs/getting-started).

To learn React, check out the [React documentation](https://reactjs.org/).

### Code Splitting

This section has moved here: [https://facebook.github.io/create-react-app/docs/code-splitting](https://facebook.github.io/create-react-app/docs/code-splitting)

### Analyzing the Bundle Size

This section has moved here: [https://facebook.github.io/create-react-app/docs/analyzing-the-bundle-size](https://facebook.github.io/create-react-app/docs/analyzing-the-bundle-size)

### Making a Progressive Web App

This section has moved here: [https://facebook.github.io/create-react-app/docs/making-a-progressive-web-app](https://facebook.github.io/create-react-app/docs/making-a-progressive-web-app)

### Advanced Configuration

This section has moved here: [https://facebook.github.io/create-react-app/docs/advanced-configuration](https://facebook.github.io/create-react-app/docs/advanced-configuration)

### Deployment

This section has moved here: [https://facebook.github.io/create-react-app/docs/deployment](https://facebook.github.io/create-react-app/docs/deployment)

### `npm run build` fails to minify

This section has moved here: [https://facebook.github.io/create-react-app/docs/troubleshooting#npm-run-build-fails-to-minify](https://facebook.github.io/create-react-app/docs/troubleshooting#npm-run-build-fails-to-minify)

