/**
 * 运行最优策略分析
 */

// 导入价格生成器（确保数据已初始化）
import "./src/lib/stock/price-generator";
import { printBestStrategyReport } from "./src/lib/stock/optimal-strategy";

printBestStrategyReport();
