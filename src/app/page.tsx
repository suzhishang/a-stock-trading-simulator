"use client";

import { useState, useCallback, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  TRADING_CONFIG,
  getStockByCode,
} from "@/lib/stock/data";
import {
  initAccount,
  buyStock,
  sellStock,
  calculateProfit,
  getTradingDays,
  STOCK_LIST,
} from "@/lib/stock/trading";
import { getStockPrice, getStockPriceHistory } from "@/lib/stock/price-generator";
import type { Account, Trade, ProfitSummary, StockPrice } from "@/lib/stock/types";

export default function StockTradingPage() {
  // 账户状态
  const [account, setAccount] = useState<Account>(initAccount());
  const [currentDate, setCurrentDate] = useState<string>(TRADING_CONFIG.startDate);
  const [tradingDays] = useState<string[]>(getTradingDays);

  // 交易对话框状态
  const [tradeDialogOpen, setTradeDialogOpen] = useState(false);
  const [tradeType, setTradeType] = useState<"buy" | "sell">("buy");
  const [selectedStock, setSelectedStock] = useState<string>("");
  const [tradeShares, setTradeShares] = useState<string>("100");
  const [tradeMessage, setTradeMessage] = useState<string>("");

  // 结算对话框
  const [settlementDialogOpen, setSettlementDialogOpen] = useState(false);
  const [finalProfit, setFinalProfit] = useState<ProfitSummary | null>(null);

  // 当前收益
  const [profit, setProfit] = useState<ProfitSummary>(() =>
    calculateProfit(account, currentDate)
  );

  // 当前股票价格列表
  const [stockPrices, setStockPrices] = useState<Map<string, StockPrice>>(new Map());

  // 更新股票价格
  useEffect(() => {
    const prices = new Map<string, StockPrice>();
    for (const stock of STOCK_LIST) {
      const price = getStockPrice(stock.code, currentDate);
      if (price) {
        prices.set(stock.code, price);
      }
    }
    setStockPrices(prices);
  }, [currentDate]);

  // 更新收益
  useEffect(() => {
    setProfit(calculateProfit(account, currentDate));
  }, [account, currentDate]);

  // 执行交易
  const handleTrade = useCallback(() => {
    const shares = parseInt(tradeShares, 10);
    if (isNaN(shares) || shares <= 0) {
      setTradeMessage("请输入有效的股数");
      return;
    }

    let result;
    if (tradeType === "buy") {
      result = buyStock(account, selectedStock, shares, currentDate);
    } else {
      result = sellStock(account, selectedStock, shares, currentDate);
    }

    setTradeMessage(result.message);
    if (result.success) {
      setAccount(result.account);
      setTimeout(() => {
        setTradeDialogOpen(false);
        setTradeMessage("");
        setTradeShares("100");
      }, 1000);
    }
  }, [account, selectedStock, tradeShares, tradeType, currentDate]);

  // 切换日期
  const handleDateChange = useCallback((direction: "prev" | "next") => {
    const currentIndex = tradingDays.indexOf(currentDate);
    if (direction === "prev" && currentIndex > 0) {
      setCurrentDate(tradingDays[currentIndex - 1]);
    } else if (direction === "next" && currentIndex < tradingDays.length - 1) {
      setCurrentDate(tradingDays[currentIndex + 1]);
    }
  }, [currentDate, tradingDays]);

  // 结算
  const handleSettlement = useCallback(() => {
    const summary = calculateProfit(account, TRADING_CONFIG.settlementDate);
    setFinalProfit(summary);
    setSettlementDialogOpen(true);
  }, [account]);

  // 打开交易对话框
  const openTradeDialog = useCallback((code: string, type: "buy" | "sell") => {
    setSelectedStock(code);
    setTradeType(type);
    setTradeShares("100");
    setTradeMessage("");
    setTradeDialogOpen(true);
  }, []);

  // 获取持仓的当前市值
  const getPositionValue = useCallback((code: string, shares: number): number => {
    const price = stockPrices.get(code);
    return price ? shares * price.close : 0;
  }, [stockPrices]);

  // 当前日期索引
  const currentDayIndex = tradingDays.indexOf(currentDate);
  const isFirstDay = currentDayIndex === 0;
  const isLastDay = currentDayIndex === tradingDays.length - 1;

  return (
    <div className="min-h-screen bg-white text-gray-900 p-4 md:p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* 头部 */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">A股模拟交易系统</h1>
            <p className="text-gray-500 mt-1">
              初始资金：{TRADING_CONFIG.initialCash.toLocaleString()} 元 | 
              交易周期：{TRADING_CONFIG.startDate} 至 {TRADING_CONFIG.endDate}
            </p>
          </div>
          
          {/* 日期选择器 */}
          <Card className="bg-white border-gray-200">
            <CardContent className="p-3 flex items-center gap-3">
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleDateChange("prev")}
                disabled={isFirstDay}
                className="border-gray-200 text-gray-500 hover:bg-gray-100"
              >
                上一日
              </Button>
              <div className="text-center min-w-[140px]">
                <div className="font-mono text-lg">{currentDate}</div>
                <div className="text-xs text-gray-500">
                  第 {currentDayIndex + 1} / {tradingDays.length} 个交易日
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleDateChange("next")}
                disabled={isLastDay}
                className="border-gray-200 text-gray-500 hover:bg-gray-100"
              >
                下一日
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* 收益概览 */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card className="bg-white border-gray-200">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-gray-500">总资产</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold font-mono">
                ¥{profit.totalAssets.toLocaleString()}
              </div>
            </CardContent>
          </Card>
          <Card className="bg-white border-gray-200">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-gray-500">现金余额</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold font-mono">
                ¥{profit.cash.toLocaleString()}
              </div>
            </CardContent>
          </Card>
          <Card className="bg-white border-gray-200">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-gray-500">持仓市值</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold font-mono">
                ¥{profit.stockValue.toLocaleString()}
              </div>
            </CardContent>
          </Card>
          <Card className="bg-white border-gray-200">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-gray-500">总收益</CardTitle>
            </CardHeader>
            <CardContent>
              <div className={`text-2xl font-bold font-mono ${profit.totalProfit >= 0 ? "text-[#10B981]" : "text-[#EF4444]"}`}>
                {profit.totalProfit >= 0 ? "+" : ""}{profit.totalProfit.toLocaleString()} ({profit.profitRate}%)
              </div>
            </CardContent>
          </Card>
        </div>

        {/* 主要内容区域 */}
        <Tabs defaultValue="stocks" className="space-y-4">
          <TabsList className="bg-white border-gray-200">
            <TabsTrigger value="stocks" className="data-[state=active]:bg-[#3B82F6]">股票行情</TabsTrigger>
            <TabsTrigger value="positions" className="data-[state=active]:bg-[#3B82F6]">我的持仓</TabsTrigger>
            <TabsTrigger value="trades" className="data-[state=active]:bg-[#3B82F6]">交易记录</TabsTrigger>
          </TabsList>

          {/* 股票行情 */}
          <TabsContent value="stocks">
            <Card className="bg-white border-gray-200">
              <CardHeader>
                <CardTitle>股票列表</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow className="border-gray-200 hover:bg-transparent">
                      <TableHead className="text-gray-500">代码</TableHead>
                      <TableHead className="text-gray-500">名称</TableHead>
                      <TableHead className="text-gray-500">行业</TableHead>
                      <TableHead className="text-gray-500 text-right">现价</TableHead>
                      <TableHead className="text-gray-500 text-right">涨跌幅</TableHead>
                      <TableHead className="text-gray-500 text-right">最高</TableHead>
                      <TableHead className="text-gray-500 text-right">最低</TableHead>
                      <TableHead className="text-gray-500 text-center">操作</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {STOCK_LIST.map((stock) => {
                      const price = stockPrices.get(stock.code);
                      if (!price) return null;
                      const isUp = price.change >= 0;

                      return (
                        <TableRow key={stock.code} className="border-gray-200 hover:bg-gray-100/50">
                          <TableCell className="font-mono">{stock.code}</TableCell>
                          <TableCell className="font-medium">{stock.name}</TableCell>
                          <TableCell className="text-gray-500">{stock.industry}</TableCell>
                          <TableCell className="text-right font-mono">{price.close.toFixed(2)}</TableCell>
                          <TableCell className={`text-right font-mono ${isUp ? "text-[#EF4444]" : "text-[#10B981]"}`}>
                            {isUp ? "+" : ""}{price.change.toFixed(2)}%
                          </TableCell>
                          <TableCell className="text-right font-mono text-gray-500">{price.high.toFixed(2)}</TableCell>
                          <TableCell className="text-right font-mono text-gray-500">{price.low.toFixed(2)}</TableCell>
                          <TableCell className="text-center">
                            <div className="flex justify-center gap-2">
                              <Button
                                size="sm"
                                onClick={() => openTradeDialog(stock.code, "buy")}
                                className="bg-[#EF4444] hover:bg-[#DC2626]"
                              >
                                买入
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => openTradeDialog(stock.code, "sell")}
                                className="border-[#10B981] text-[#10B981] hover:bg-[#10B981]/20"
                                disabled={!account.positions.find(p => p.code === stock.code)}
                              >
                                卖出
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* 我的持仓 */}
          <TabsContent value="positions">
            <Card className="bg-white border-gray-200">
              <CardHeader>
                <CardTitle>持仓明细</CardTitle>
              </CardHeader>
              <CardContent>
                {account.positions.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">暂无持仓</div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow className="border-gray-200 hover:bg-transparent">
                        <TableHead className="text-gray-500">代码</TableHead>
                        <TableHead className="text-gray-500">名称</TableHead>
                        <TableHead className="text-gray-500 text-right">持仓股数</TableHead>
                        <TableHead className="text-gray-500 text-right">成本价</TableHead>
                        <TableHead className="text-gray-500 text-right">现价</TableHead>
                        <TableHead className="text-gray-500 text-right">持仓市值</TableHead>
                        <TableHead className="text-gray-500 text-right">盈亏</TableHead>
                        <TableHead className="text-gray-500 text-center">操作</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {account.positions.map((position) => {
                        const price = stockPrices.get(position.code);
                        const currentPrice = price?.close || position.avgCost;
                        const value = position.shares * currentPrice;
                        const profit = value - position.totalCost;
                        const profitRate = (profit / position.totalCost) * 100;
                        const isProfit = profit >= 0;

                        return (
                          <TableRow key={position.code} className="border-gray-200 hover:bg-gray-100/50">
                            <TableCell className="font-mono">{position.code}</TableCell>
                            <TableCell className="font-medium">{position.name}</TableCell>
                            <TableCell className="text-right font-mono">{position.shares}</TableCell>
                            <TableCell className="text-right font-mono">{position.avgCost.toFixed(2)}</TableCell>
                            <TableCell className="text-right font-mono">{currentPrice.toFixed(2)}</TableCell>
                            <TableCell className="text-right font-mono">¥{value.toFixed(2)}</TableCell>
                            <TableCell className={`text-right font-mono ${isProfit ? "text-[#EF4444]" : "text-[#10B981]"}`}>
                              {isProfit ? "+" : ""}{profit.toFixed(2)} ({profitRate.toFixed(2)}%)
                            </TableCell>
                            <TableCell className="text-center">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => openTradeDialog(position.code, "sell")}
                                className="border-[#10B981] text-[#10B981] hover:bg-[#10B981]/20"
                              >
                                卖出
                              </Button>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* 交易记录 */}
          <TabsContent value="trades">
            <Card className="bg-white border-gray-200">
              <CardHeader>
                <CardTitle>交易明细</CardTitle>
              </CardHeader>
              <CardContent>
                {account.trades.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">暂无交易记录</div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow className="border-gray-200 hover:bg-transparent">
                        <TableHead className="text-gray-500">日期</TableHead>
                        <TableHead className="text-gray-500">时间</TableHead>
                        <TableHead className="text-gray-500">代码</TableHead>
                        <TableHead className="text-gray-500">名称</TableHead>
                        <TableHead className="text-gray-500">类型</TableHead>
                        <TableHead className="text-gray-500 text-right">股数</TableHead>
                        <TableHead className="text-gray-500 text-right">价格</TableHead>
                        <TableHead className="text-gray-500 text-right">金额</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {account.trades.map((trade) => (
                        <TableRow key={trade.id} className="border-gray-200 hover:bg-gray-100/50">
                          <TableCell className="font-mono">{trade.date}</TableCell>
                          <TableCell className="font-mono text-gray-500">{trade.time}</TableCell>
                          <TableCell className="font-mono">{trade.code}</TableCell>
                          <TableCell className="font-medium">{trade.name}</TableCell>
                          <TableCell>
                            <Badge className={trade.type === "buy" ? "bg-[#EF4444]" : "bg-[#10B981]"}>
                              {trade.type === "buy" ? "买入" : "卖出"}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right font-mono">{trade.shares}</TableCell>
                          <TableCell className="text-right font-mono">{trade.price.toFixed(2)}</TableCell>
                          <TableCell className="text-right font-mono">¥{trade.amount.toFixed(2)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* 底部操作栏 */}
        <Card className="bg-white border-gray-200">
          <CardContent className="p-4 flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="text-gray-500">
              <span className="font-medium">交易提示：</span>
              A股买入最小单位为100股（1手），卖出需持有对应股票
            </div>
            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={() => setAccount(initAccount())}
                className="border-[#F59E0B] text-[#F59E0B] hover:bg-[#F59E0B]/20"
              >
                重置账户
              </Button>
              <Button
                onClick={handleSettlement}
                className="bg-[#3B82F6] hover:bg-[#2563EB]"
              >
                期末结算 ({TRADING_CONFIG.settlementDate})
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 交易对话框 */}
      <Dialog open={tradeDialogOpen} onOpenChange={setTradeDialogOpen}>
        <DialogContent className="bg-white border-gray-200 text-gray-900">
          <DialogHeader>
            <DialogTitle>
              {tradeType === "buy" ? "买入股票" : "卖出股票"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-4 gap-4">
              <Label className="text-gray-500">股票代码</Label>
              <div className="col-span-3 font-mono">{selectedStock}</div>
            </div>
            <div className="grid grid-cols-4 gap-4">
              <Label className="text-gray-500">股票名称</Label>
              <div className="col-span-3">{getStockByCode(selectedStock)?.name}</div>
            </div>
            <div className="grid grid-cols-4 gap-4">
              <Label className="text-gray-500">当前价格</Label>
              <div className="col-span-3 font-mono">
                ¥{stockPrices.get(selectedStock)?.close.toFixed(2) || "—"}
              </div>
            </div>
            <Separator className="bg-gray-200" />
            <div className="grid grid-cols-4 gap-4 items-center">
              <Label className="text-gray-500">买入股数</Label>
              <Input
                type="number"
                value={tradeShares}
                onChange={(e) => setTradeShares(e.target.value)}
                step={100}
                min={100}
                className="col-span-3 bg-gray-50 border-gray-200 text-gray-900"
              />
            </div>
            {tradeMessage && (
              <div className={`text-sm ${tradeMessage.includes("成功") ? "text-[#10B981]" : "text-[#EF4444]"}`}>
                {tradeMessage}
              </div>
            )}
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setTradeDialogOpen(false)}
              className="border-gray-200 text-gray-500"
            >
              取消
            </Button>
            <Button
              onClick={handleTrade}
              className={tradeType === "buy" ? "bg-[#EF4444] hover:bg-[#DC2626]" : "bg-[#10B981] hover:bg-[#059669]"}
            >
              确认{tradeType === "buy" ? "买入" : "卖出"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 结算对话框 */}
      <Dialog open={settlementDialogOpen} onOpenChange={setSettlementDialogOpen}>
        <DialogContent className="bg-white border-gray-200 text-gray-900 max-w-2xl">
          <DialogHeader>
            <DialogTitle>期末结算报告 - {TRADING_CONFIG.settlementDate}</DialogTitle>
          </DialogHeader>
          {finalProfit && (
            <div className="space-y-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <Card className="bg-gray-50 border-gray-200">
                  <CardContent className="p-4">
                    <div className="text-sm text-gray-500">初始资金</div>
                    <div className="text-2xl font-bold font-mono">
                      ¥{TRADING_CONFIG.initialCash.toLocaleString()}
                    </div>
                  </CardContent>
                </Card>
                <Card className="bg-gray-50 border-gray-200">
                  <CardContent className="p-4">
                    <div className="text-sm text-gray-500">期末总资产</div>
                    <div className="text-2xl font-bold font-mono">
                      ¥{finalProfit.totalAssets.toLocaleString()}
                    </div>
                  </CardContent>
                </Card>
                <Card className="bg-gray-50 border-gray-200">
                  <CardContent className="p-4">
                    <div className="text-sm text-gray-500">现金余额</div>
                    <div className="text-2xl font-bold font-mono">
                      ¥{finalProfit.cash.toLocaleString()}
                    </div>
                  </CardContent>
                </Card>
                <Card className="bg-gray-50 border-gray-200">
                  <CardContent className="p-4">
                    <div className="text-sm text-gray-500">持仓市值</div>
                    <div className="text-2xl font-bold font-mono">
                      ¥{finalProfit.stockValue.toLocaleString()}
                    </div>
                  </CardContent>
                </Card>
              </div>
              <Separator className="bg-gray-200" />
              <div className="text-center py-4">
                <div className="text-sm text-gray-500">总收益</div>
                <div className={`text-4xl font-bold font-mono ${finalProfit.totalProfit >= 0 ? "text-[#EF4444]" : "text-[#10B981]"}`}>
                  {finalProfit.totalProfit >= 0 ? "+" : ""}¥{finalProfit.totalProfit.toLocaleString()}
                </div>
                <div className={`text-xl font-mono mt-2 ${finalProfit.totalProfit >= 0 ? "text-[#EF4444]" : "text-[#10B981]"}`}>
                  收益率：{finalProfit.profitRate}%
                </div>
              </div>
              
              {/* 交易汇总 */}
              <Separator className="bg-gray-200" />
              <div className="space-y-2">
                <div className="text-sm text-gray-500">交易汇总</div>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>总交易次数：{account.trades.length} 次</div>
                  <div>
                    买入次数：{account.trades.filter(t => t.type === "buy").length} 次
                  </div>
                  <div>
                    卖出次数：{account.trades.filter(t => t.type === "sell").length} 次
                  </div>
                  <div>
                    持仓股票：{account.positions.length} 只
                  </div>
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button
              onClick={() => setSettlementDialogOpen(false)}
              className="bg-[#3B82F6] hover:bg-[#2563EB]"
            >
              关闭
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
