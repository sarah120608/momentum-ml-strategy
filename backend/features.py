import pandas as pd
import numpy as np
import ta

TICKERS = ['AAPL', 'MSFT', 'GOOGL', 'AMZN', 'META', 'TSLA', 'JPM', 'V', 'JNJ', 'BRK-B']

FEATURE_COLS = [
    'ret_1d', 'ret_3d', 'ret_5d', 'ret_10d', 'ret_21d', 'ret_63d',
    'close_vs_ma5', 'close_vs_ma10', 'close_vs_ma20', 'close_vs_ma50', 'close_vs_ma200',
    'dist_52w_high', 'ma5_vs_ma20', 'ma20_vs_ma50', 'golden_cross',
    'rsi_14', 'rsi_7',
    'macd', 'macd_signal', 'macd_diff',
    'bb_pct', 'bb_width',
    'stoch_k', 'stoch_d',
    'vol_ratio', 'vol_ret_corr', 'obv_signal',
    'vol_5d', 'vol_21d', 'vol_ratio_short_long', 'atr_pct',
    'gap', 'range_pct', 'close_pos', 'upper_shadow', 'lower_shadow'
]


def engineer_features(df: pd.DataFrame) -> pd.DataFrame:
    d = df.copy()

    # -- Momentum --
    for n in [1, 3, 5, 10, 21, 63]:
        d[f'ret_{n}d'] = d['Close'].pct_change(n)

    for n in [5, 10, 20, 50, 200]:
        ma = d['Close'].rolling(n).mean()
        d[f'close_vs_ma{n}'] = (d['Close'] - ma) / ma

    ma5  = d['Close'].rolling(5).mean()
    ma20 = d['Close'].rolling(20).mean()
    ma50 = d['Close'].rolling(50).mean()
    ma200= d['Close'].rolling(200).mean()

    d['high_52w']      = d['Close'].rolling(252).max()
    d['dist_52w_high'] = (d['Close'] - d['high_52w']) / d['high_52w']
    d['ma5_vs_ma20']   = (ma5  - ma20) / ma20
    d['ma20_vs_ma50']  = (ma20 - ma50) / ma50
    d['golden_cross']  = (ma50 > ma200).astype(int)

    # -- Technical Indicators --
    d['rsi_14']      = ta.momentum.RSIIndicator(d['Close'], window=14).rsi()
    d['rsi_7']       = ta.momentum.RSIIndicator(d['Close'], window=7).rsi()

    macd_obj         = ta.trend.MACD(d['Close'])
    d['macd']        = macd_obj.macd()
    d['macd_signal'] = macd_obj.macd_signal()
    d['macd_diff']   = macd_obj.macd_diff()

    bb               = ta.volatility.BollingerBands(d['Close'], window=20)
    d['bb_pct']      = bb.bollinger_pband()
    d['bb_width']    = bb.bollinger_wband()

    stoch            = ta.momentum.StochasticOscillator(d['High'], d['Low'], d['Close'])
    d['stoch_k']     = stoch.stoch()
    d['stoch_d']     = stoch.stoch_signal()

    # -- Volume --
    vol_ma20         = d['Volume'].rolling(20).mean()
    d['vol_ratio']   = d['Volume'] / vol_ma20
    d['vol_ret_corr']= d['ret_1d'].rolling(10).corr(d['Volume'].pct_change())
    obv              = ta.volume.OnBalanceVolumeIndicator(d['Close'], d['Volume']).on_balance_volume()
    d['obv_signal']  = (obv > obv.rolling(20).mean()).astype(int)

    # -- Volatility --
    d['vol_5d']               = d['ret_1d'].rolling(5).std()  * np.sqrt(252)
    d['vol_21d']              = d['ret_1d'].rolling(21).std() * np.sqrt(252)
    d['vol_ratio_short_long'] = d['vol_5d'] / d['vol_21d']
    atr                       = ta.volatility.AverageTrueRange(d['High'], d['Low'], d['Close'], window=14)
    d['atr_pct']              = atr.average_true_range() / d['Close']

    # -- Microstructure --
    d['gap']          = (d['Open'] - d['Close'].shift(1)) / d['Close'].shift(1)
    d['range_pct']    = (d['High'] - d['Low']) / d['Close']
    d['close_pos']    = (d['Close'] - d['Low']) / (d['High'] - d['Low'] + 1e-9)
    d['upper_shadow'] = (d['High'] - d[['Open','Close']].max(axis=1)) / d['Close']
    d['lower_shadow'] = (d[['Open','Close']].min(axis=1) - d['Low']) / d['Close']

    # -- Target --
    d['fwd_ret_5d'] = d['Close'].pct_change(5).shift(-5)
    d['target']     = (d['fwd_ret_5d'] > 0).astype(int)

    return d
